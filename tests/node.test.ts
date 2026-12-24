import { spawnSync } from 'node:child_process'

import { expect, it } from 'vitest'

const numeric: unknown = expect.any(Number)
function run(name: string, ...args: string[]) {
  const result = spawnSync(process.execPath, ['examples/node/' + name + '.ts', ...args], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
  })
  expect(result.status, result.error?.message ?? result.stderr).toBe(0)
  const data: unknown = JSON.parse(result.stdout)
  return data
}

it('先交还调用栈，再从回环连接读到真实健康响应', () => {
  expect(run('io')).toEqual({
    events: ['call', 'returned', 'handler', 'headers', 'end'],
    status: 200,
    body: { status: 'ok' },
  })
})

it('同一文件 I/O 回调中先进入 check 再运行新定时器', () => {
  const observed = run('loop')
  expect(observed).toMatchObject({
    io: ['read', 'check', 'timer'],
    top: expect.arrayContaining(['timer', 'check']) as unknown,
  })
})

it('ESM 顶层 await 恢复后与普通回调的 nextTick 位置不同', () => {
  expect(run('queues')).toEqual({
    esm: ['sync', 'promise', 'micro', 'tick'],
    callback: ['sync', 'tick', 'promise', 'micro'],
  })
})

it('漏等的任务已报成功却异常退出，显式等待才能由本层捕获', () => {
  expect(run('errors')).toEqual({
    forgot: { status: 1, events: ['success', 'cleanup', 'write'], unhandled: true },
    waited: { status: 0, events: ['write', 'caught', 'cleanup'], unhandled: false },
  })
})

it('相同四个查询按两条一批执行，观测峰值从四降到二', () => {
  expect(run('concurrency')).toEqual({
    all: { peak: 4, statuses: [200, 404, 200, 404] },
    batches: { peak: 2, statuses: [200, 404, 200, 404] },
  })
})

it('跨字符断点的逐块解码会损坏文本，截断尾部必须被识别', () => {
  expect(run('encoding')).toEqual({
    units: 4,
    bytes: 8,
    broken: 'A���🚲',
    complete: 'A界🚲',
    truncated: true,
  })
})

it('相同 8 KiB 慢写，等 drain 限制积压且不重发已接受的块', () => {
  expect(run('pressure')).toEqual({
    ignored: { peak: 8192, bytes: 8192, waits: 0 },
    paced: { peak: 2048, bytes: 8192, waits: 4 },
  })
})

it('临时根内可读，父目录和同名前缀目录被拒，触发失败后仍清理', () => {
  expect(run('paths')).toEqual({
    allowed: 'Lin',
    outside: 'denied',
    sibling: 'denied',
    missing: 'ENOENT',
    cleaned: true,
  })
})

it('回环 TLS 新连接分开记录解析、握手、首块与处理时间', () => {
  const data = run('connection')
  expect(data).toMatchObject({
    events: ['lookup', 'connect', 'secureConnect', 'data', 'end'],
    body: 'ok',
    protocol: 'TLSv1.2',
    ms: { lookup: numeric, tcp: numeric, tls: numeric, wait: numeric, service: numeric },
  })
})

it('主线程、Worker、Cluster 完成同一计算并独立测量心跳', () => {
  const sample = { sum: 12000000, maxGapMs: numeric, elapsedMs: numeric, beats: numeric }
  expect(run('cpu')).toMatchObject({
    main: { ...sample, beats: 0 },
    worker: sample,
    cluster: sample,
  })
})

it('停止接入后允许在途读完，过期关闭卡住的连接并清除计时器', () => {
  expect(run('shutdown')).toMatchObject({
    normal: { listening: false, body: 'ab', forced: false },
    stalled: { listening: false, body: 'interrupted', forced: true },
    timerHeld: true,
    timerReleased: true,
  })
})

it('从两次真实堆快照中识别被集合保留和释放的样本', () => {
  expect(run('heap')).toEqual({ held: 128, released: 0 })
})
