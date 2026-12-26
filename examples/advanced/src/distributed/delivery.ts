import assert from 'node:assert/strict'

import { withQueue } from './queue.js'

await withQueue(async (_db, _tenantId, channel) => {
  // 这里请 RabbitMQ 取一个临时队列名，不碰真正的工单消息。
  const { queue } = await channel.assertQueue('', { durable: false, exclusive: true })
  channel.sendToQueue(queue, Buffer.from('T-42'))
  await channel.waitForConfirms()
  console.log('发布已确认，消费者还没取')

  const first = await channel.get(queue, { noAck: false })
  assert.ok(first)
  console.log('第一次取到', first.content.toString())
  const retry = process.argv.includes('--requeue')
  if (retry) channel.nack(first, false, true)
  else channel.ack(first)

  const second = await channel.get(queue, { noAck: false })
  if (second) {
    console.log('又取到', second.content.toString(), 'redelivered', second.fields.redelivered)
    assert.ok(second.fields.redelivered)
    channel.ack(second)
  } else {
    console.log('第二次，队列空了')
  }
  assert.equal(Boolean(second), retry)
  assert.equal(await channel.get(queue, { noAck: false }), false)
})
