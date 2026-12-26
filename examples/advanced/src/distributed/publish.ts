import { Claimed, queue, withQueue } from './queue.js'

await withQueue(async (db, tenantId, channel) => {
  const pending = await db.withTenant(
    tenantId,
    (tx) => tx.$queryRaw`
    SELECT event_id, tenant_id, ticket_id, actor_id
    FROM outbox WHERE sent_at IS NULL AND tenant_id = ${tenantId}::uuid`,
  )
  let returned = false
  channel.on('return', () => {
    returned = true
  })

  for (const event of Claimed.array().parse(pending)) {
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(event)), {
      persistent: true,
      mandatory: true,
      messageId: event.event_id,
    })
    await channel.waitForConfirms()
    if (returned) throw new Error('消息未路由到队列')
    if (process.argv.includes('--stop-after-confirm')) {
      console.log('已确认，故意跳过写回', event.event_id)
      continue
    }
    await db.withTenant(
      tenantId,
      (tx) => tx.$executeRaw`
      UPDATE outbox SET sent_at = now() WHERE event_id = ${event.event_id}::uuid`,
    )
    console.log('已确认并写回', event.event_id)
  }
})
