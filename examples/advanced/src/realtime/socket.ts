import assert from 'node:assert/strict'
import { once } from 'node:events'

import { WebSocket } from 'ws'
import { z } from 'zod'

const Message = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready'), tenantId: z.uuid() }),
  z.strictObject({ type: z.literal('ticket.claimed'), ticketId: z.uuid() }),
  z.strictObject({ type: z.literal('status'), ticketId: z.uuid(), status: z.string() }),
])

export async function connect(url: string) {
  const client = new WebSocket(url.replace('http:', 'ws:') + '/events', {
    origin: 'http://127.0.0.1:15173',
  })
  const events: string[] = []
  const responses: z.infer<typeof Message>[] = []
  client.on('message', (data) => {
    assert.ok(Buffer.isBuffer(data))
    const message = Message.parse(JSON.parse(data.toString('utf8')))
    if (message.type === 'ticket.claimed') events.push(message.ticketId)
    else responses.push(message)
  })
  await once(client, 'open', { signal: AbortSignal.timeout(5000) })

  // 这个小客户端一次只问一个问题，收到答复以后才问下一个。
  async function ask(data: object) {
    const signal = AbortSignal.timeout(5000)
    client.send(JSON.stringify(data))
    while (!responses.length) await once(client, 'message', { signal })
    return responses.shift()
  }

  return {
    client,
    events,
    async join(token: string, tenantId: string) {
      assert.deepEqual(await ask({ token, tenantId }), { type: 'ready', tenantId })
    },
    async status(ticketId: string) {
      const result = await ask({ type: 'status', ticketId })
      assert.equal(result?.type, 'status')
      assert.equal(result.ticketId, ticketId)
      return result.status
    },
  }
}
