import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { parentPort, threadId, Worker, workerData } from 'node:worker_threads'

const tickets: string[] = []
function read() {
  return { pid: process.pid, threadId, count: tickets.length }
}

if (parentPort) {
  const received: unknown = workerData
  if (typeof received === 'string') tickets.push(received)
  parentPort.postMessage(read())
} else if (process.argv.includes('--child')) {
  console.log(JSON.stringify(read()))
} else {
  tickets.push('T-42')
  const worker = new Worker(new URL(import.meta.url), {
    workerData: process.argv.includes('--send') ? tickets[0] : undefined,
  })
  const report: unknown = (await once(worker, 'message'))[0]
  const child = execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--child'], {
    encoding: 'utf8',
    windowsHide: true,
  })
  console.log('主线程', read())
  console.log('工作线程', report)
  console.log('子进程', JSON.parse(child))
}
