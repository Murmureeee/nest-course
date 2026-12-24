import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { get, type IncomingMessage } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

import type { Mode, Stats } from '../../examples/node/export.ts'

const phase = process.argv[4]
if (phase !== undefined && phase !== 'archive') throw new Error('可选第三个参数为 archive')
const archive = phase === 'archive'
const MiB = 1024 * 1024
const size = Number(process.argv[2] ?? 16)
const rate = Number(process.argv[3] ?? 8)
if (
  !Number.isInteger(size) ||
  size < 1 ||
  size > 64 ||
  !Number.isInteger(rate) ||
  rate < 1 ||
  rate > 64
)
  throw new RangeError('文件 MiB 与读取 MiB/s 都取 1～64 的整数')
const block = Buffer.from('1,Lin A\n2,Mei B\n'.repeat(4096))

async function consume(port: number, cancel: boolean) {
  const start = performance.now()
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    get(
      {
        host: '127.0.0.1',
        port,
        path: archive ? '/api/v1/archives/daily' : '/api/v1/users/export',
        agent: false,
      },
      resolve,
    ).once('error', reject)
  })
  assert.equal(response.statusCode, 200)
  assert.match(response.headers['content-type'] ?? '', /^text\/csv/)
  assert.ok(response.headers['x-request-id'])
  let bytes = 0,
    first = 0
  for await (const chunk of response) {
    if (!first) first = performance.now()
    assert.ok(Buffer.isBuffer(chunk))
    // TCP 不保留文件块边界。按绝对偏移比较每一个字节。
    for (let offset = 0; offset < chunk.length;) {
      const pos = bytes % block.length
      const count = Math.min(block.length - pos, chunk.length - offset)
      assert.ok(
        chunk.subarray(offset, offset + count).equals(block.subarray(pos, pos + count)),
        'CSV 内容不符',
      )
      bytes += count
      offset += count
    }
    if (cancel) break // 退出异步迭代会销毁响应流
    const remaining = first + (bytes * 1000) / (rate * MiB) - performance.now()
    if (remaining > 0) await delay(Math.ceil(remaining))
  }
  if (!cancel) assert.equal(bytes, size * MiB)
  return { bytes, firstMs: first - start, totalMs: performance.now() - start }
}

async function measure(file: string, mode: Mode | 'archive', cancel = false) {
  const child = fork(new URL('./server.ts', import.meta.url), [file, mode], {
    timeout: Math.ceil((size / rate + 10) * 1000),
  })
  const exited = once(child, 'exit')
  const ready = new Promise<number>((resolve, reject) => {
    child.once('exit', () => reject(new Error('测量服务启动失败')))
    child.once('message', (port: unknown) =>
      typeof port === 'number' ? resolve(port) : reject(new Error('缺少端口')),
    )
  })
  try {
    const port = await ready
    const report = once(child, 'message')
    const timing = await consume(port, cancel)
    await exited
    assert.equal(child.exitCode, 0)
    const stats = (await report)[0] as Stats
    assert.equal(stats.complete, !cancel)
    if (mode !== 'readFile') assert.equal(stats.sourceClosed, true, '检查文件源是否关闭')
    return { mode, ...timing, ...stats, deltaRSS: stats.peakRSS - stats.baseRSS }
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill()
    await exited
  }
}
const dir = await mkdtemp(join(tmpdir(), 'course-export-'))
try {
  const file = join(dir, 'users.csv')
  for (let i = 0; i < (size * MiB) / block.length; i++) await writeFile(file, block, { flag: 'a' })
  const runs = archive
    ? [await measure(file, 'archive')]
    : [await measure(file, 'readFile'), await measure(file, 'pipeline')]
  const cancel = await measure(file, archive ? 'archive' : 'pipeline', true)
  console.log(JSON.stringify({ sizeMiB: size, rateMiBps: rate, runs, cancel }, null, 2))
} finally {
  await rm(dir, { recursive: true, force: true })
}
