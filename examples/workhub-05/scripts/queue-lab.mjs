import { once } from 'node:events'

import { Queue, Worker } from 'bullmq'
import { z } from 'zod'

const connection = { host: process.env.REDIS_HOST, port: Number(process.env.REDIS_PORT) }
const name = 'workhub-lab-' + process.pid
const queue = new Queue(name, { connection })
let worker
try {
  const job = await queue.add('print', { ticketId: 'demo' }, { removeOnComplete: true })
  console.log('已入队', job.id, '等待中', await queue.getWaitingCount())

  worker = new Worker(
    name,
    async (task) => {
      const data = z.object({ ticketId: z.string() }).parse(task.data)
      console.log('开始处理', task.id, data.ticketId)
    },
    { connection },
  )
  await once(worker, 'completed', { signal: AbortSignal.timeout(10000) })
  console.log('等待中', await queue.getWaitingCount())
} finally {
  await worker?.close()
  await queue.close()
}
