import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'

import pg from 'pg'
import { z } from 'zod'

import { database, openLab } from '../lab.js'
import { List, POOL } from './list.js'
import { Traces } from './traces.js'

const Summary = z.object({
  total: z.number(),
  perSecond: z.number(),
  p95: z.number(),
  failed: z.number(),
  passed: z.number(),
})

async function k6(url: string, tenantId: string, token: string) {
  const script = await readFile(new URL('./load.js', import.meta.url))
  const child = spawn(
    'docker',
    [
      'run',
      '--rm',
      '-i',
      '-e',
      'COURSE_URL',
      '-e',
      'COURSE_TENANT',
      '-e',
      'COURSE_TOKEN',
      '-e',
      'COURSE_EXPECTED',
      'grafana/k6:1.3.0',
      'run',
      '--quiet',
      '-',
    ],
    {
      env: {
        ...process.env,
        COURSE_URL: url.replace('127.0.0.1', 'host.docker.internal'),
        COURSE_TENANT: tenantId,
        COURSE_TOKEN: token,
        COURSE_EXPECTED: process.argv.includes('--wrong-count') ? '21' : '20',
      },
      stdio: ['pipe', 'pipe', 'inherit'],
      timeout: 90000,
    },
  )
  let json = ''
  child.stdout.on('data', (chunk: Buffer) => {
    json += chunk.toString()
  })
  child.stdin.end(script)
  const code: unknown = (await once(child, 'close'))[0]
  if (code !== 0 && process.argv.includes('--wrong-count') && json) {
    const result = Summary.parse(JSON.parse(json))
    console.log('错误率', result.failed, '内容检查通过率', result.passed)
    throw new Error('接口返回 20 张，不满足故意写错的 21 张')
  }
  if (code !== 0)
    throw new Error('请确认 Docker Desktop 能访问宿主机，并检查上面的 k6 错误。' + json)
  return Summary.parse(JSON.parse(json))
}

async function measure(max: number) {
  const pool = new pg.Pool({ connectionString: database, max, connectionTimeoutMillis: 3000 })
  const lab = await openLab([List], [Traces, { provide: POOL, useValue: pool }])
  try {
    const tenantId = await lab.tenant('bench')
    const lin = await lab.actor('lin', tenantId)
    const rows = await lab.db.withTenant(tenantId, (tx) => tx.ticket.count({ where: { tenantId } }))
    assert.equal(rows, 5000)
    const traces = lab.app.get(Traces)
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        const response = await fetch(lab.url + '/api/tickets', { headers: lin.headers })
        assert.equal(response.status, 200)
        assert.equal(z.array(z.object({ id: z.uuid() })).parse(await response.json()).length, 20)
      }),
    )
    traces.exporter.reset()
    const result = await k6(lab.url, tenantId, lin.accessToken)
    assert.equal(result.total, 160)
    assert.equal(result.failed, 0)
    assert.equal(result.passed, 1)
    console.log(
      '请求数',
      result.total,
      '连接上限',
      max,
      'P95',
      result.p95.toFixed(2),
      'ms',
      result.perSecond.toFixed(2),
      '请求/秒',
      '错误率',
      result.failed,
    )
    if (!process.argv.includes('--baseline')) await traces.sample(result.total)
  } finally {
    await lab.app.close()
    await pool.end()
  }
}

const order = process.argv.includes('--reverse') ? [4, 1] : [1, 4]
for (const max of process.argv.includes('--baseline') ? [1] : order) {
  await measure(max)
}
