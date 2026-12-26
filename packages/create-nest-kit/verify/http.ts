import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'

export async function withServer(dir: string, check: (base: string) => Promise<void>) {
  const env = { ...process.env, HOST: '127.0.0.1', PORT: '0' } as NodeJS.ProcessEnv
  for (const key of ['DATABASE_URL', 'REDIS_HOST', 'REDIS_PORT', 'NODE_PATH']) delete env[key]
  const app = spawn(process.execPath, ['--env-file-if-exists=.env', 'dist/main.js'], {
    cwd: dir,
    windowsHide: true,
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  let log = ''
  app.stdout.setEncoding('utf8')
  app.stdout.on('data', (text: string) => {
    log += text
  })
  try {
    for (let attempt = 0; attempt < 300; attempt++) {
      const url = /listening (http:\/\/127\.0\.0\.1:\d+)\r?\n/.exec(log)?.[1]
      if (url) return await check(url)
      if (app.exitCode !== null) break
      await delay(100)
    }
    throw new Error('服务没有在 30 秒内开始监听，请单独运行 pnpm start')
  } finally {
    if (app.exitCode === null && app.signalCode === null) {
      const closed = once(app, 'exit')
      app.kill('SIGTERM')
      const timeout = setTimeout(() => app.kill('SIGKILL'), 5000)
      try {
        await closed
      } finally {
        clearTimeout(timeout)
      }
    }
  }
}

export async function call(base: string, path: string, status: number, body?: object) {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(5000),
    ...(body
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  })
  assert.equal(response.status, status, path + ' 返回 ' + response.status)
  const result: unknown = await response.json()
  assert.ok(result && typeof result === 'object')
  return result
}

export async function verifyHttp(dir: string, flags: string[]) {
  let id: string | undefined
  await withServer(dir, async (base) => {
    assert.deepEqual(await call(base, '/health', 200), { status: 'ok' })
    assert.deepEqual(await call(base, '/echo', 201, { text: ' hi ' }), { text: 'hi' })
    await call(base, '/echo', 400, { text: '  ' })
    if (flags.includes('standard')) {
      const note = await call(base, '/notes', 201, { text: '我的第一条笔记' })
      assert.ok('id' in note && typeof note.id === 'string')
      id = note.id
    }
    if (flags.includes('--openapi')) {
      const doc = await call(base, '/openapi.json', 200)
      assert.ok('paths' in doc && JSON.stringify(doc.paths).includes('/health'))
    }
    if (flags.includes('--redis'))
      assert.deepEqual(await call(base, '/cache/ping', 200), { reply: 'PONG' })
    if (flags.includes('--bullmq')) {
      const response = await fetch(base + '/jobs', {
        method: 'POST',
        signal: AbortSignal.timeout(5000),
      })
      assert.equal(response.status, 201)
      const job: unknown = await response.json()
      assert.ok(job && typeof job === 'object' && 'id' in job && typeof job.id === 'string')
      let state: unknown
      for (let i = 0; i < 40; i++) {
        state = await call(base, '/jobs/' + job.id, 200)
        if (state && typeof state === 'object' && 'state' in state && state.state === 'completed')
          break
        await delay(100)
      }
      assert.deepEqual(state, { state: 'completed' })
    }
    console.log('实际端口验收通过', base, flags.join(' '))
  })
  if (id) {
    await withServer(dir, async (base) => {
      assert.deepEqual(await call(base, '/notes/' + id, 200), { id, text: '我的第一条笔记' })
      console.log('重启后仍能读到同一条笔记')
    })
  }
}
