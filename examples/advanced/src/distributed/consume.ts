import { Claimed, queue, withQueue } from './queue.js'

await withQueue(async (db, tenantId, channel) => {
  // 练习用短进程，一次读完当前队列便退出。
  for (;;) {
    const message = await channel.get(queue, { noAck: false })
    if (!message) return
    const event = Claimed.parse(JSON.parse(message.content.toString('utf8')))
    if (event.tenant_id !== tenantId || event.event_id !== message.properties.messageId) {
      throw new Error('事件与订阅不符')
    }
    const added = await db.withTenant(
      tenantId,
      (tx) => tx.$executeRaw`
      INSERT INTO notifications (event_id, tenant_id, ticket_id, actor_id)
      VALUES (${event.event_id}::uuid, ${tenantId}::uuid, ${event.ticket_id}::uuid, ${event.actor_id}::uuid)
      ON CONFLICT (event_id) DO NOTHING`,
    )
    channel.ack(message)
    console.log(added === 1 ? '新建通知' : '跳过重复事件', event.event_id)
  }
})
