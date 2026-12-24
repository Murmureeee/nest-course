import cluster from 'node:cluster'
import { once } from 'node:events'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'

function count() {
  let sum = 0
  for (let i = 0; i < 120_000_000; i++) if (i % 10 === 0) sum++
  return sum
}
async function measure(job: () => Promise<unknown>) {
  const start = performance.now()
  let last = start,
    maxGapMs = 0,
    beats = 0
  function mark() {
    const now = performance.now()
    maxGapMs = Math.max(maxGapMs, now - last)
    last = now
  }
  const clock = setInterval(() => {
    mark()
    beats++
  }, 5)
  try {
    const sum = await job()
    mark() // 连一次心跳都来不及时，也要把尾段计入
    return { sum, beats, maxGapMs, elapsedMs: last - start }
  } finally {
    clearInterval(clock)
  }
}
if (!isMainThread) {
  parentPort?.postMessage(count())
} else if (cluster.isWorker) {
  process.send?.(count())
  process.disconnect()
} else {
  const main = await measure(() => Promise.resolve(count()))
  const worker = await measure(async () => {
    const thread = new Worker(new URL(import.meta.url))
    try {
      const sum: unknown = (await once(thread, 'message'))[0]
      return sum
    } finally {
      await thread.terminate()
    }
  })
  const child = await measure(async () => {
    const task = cluster.fork()
    const exited = once(task, 'exit')
    const sum: unknown = (await once(task, 'message'))[0]
    await exited
    return sum
  })
  console.log(JSON.stringify({ main, worker, cluster: child }))
}
