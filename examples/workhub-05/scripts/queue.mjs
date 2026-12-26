import { Queue } from 'bullmq'

const command = process.argv[2] ?? 'status'
if (!['pause', 'resume', 'status'].includes(command)) throw new Error('用 pause、resume 或 status')
const queue = new Queue('workhub-claims', {
  connection: {
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: Number(process.env.REDIS_PORT ?? 6379),
    maxRetriesPerRequest: 1,
  },
})
try {
  if (command === 'pause') await queue.pause()
  if (command === 'resume') await queue.resume()
  console.log({
    paused: await queue.isPaused(),
    counts: await queue.getJobCounts('paused', 'waiting', 'active', 'completed', 'failed'),
  })
} finally {
  await queue.close()
}
