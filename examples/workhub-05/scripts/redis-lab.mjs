import { setTimeout as wait } from 'node:timers/promises'

import { Redis } from 'ioredis'

const client = new Redis({
  host: process.env.REDIS_HOST ?? '127.0.0.1',
  port: Number(process.env.REDIS_PORT ?? 6379),
  retryStrategy: () => null,
})
const key = 'workhub:lab:' + process.pid

try {
  await client.set(key, '0', 'EX', 2)
  const first = await client.get(key)
  console.log('到期前', first, typeof first, await client.ttl(key))
  await wait(2300)
  const second = await client.get(key)
  console.log('到期后', second, second === null, await client.ttl(key))
} finally {
  client.disconnect()
}
