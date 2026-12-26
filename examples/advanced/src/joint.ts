import assert from 'node:assert/strict'
import { once } from 'node:events'

import { WebSocket } from 'ws'
import { z } from 'zod'

import { AttachmentNotices, Attachments } from './files/attachments.js'
import { Catalog } from './files/catalog.js'
import { Objects } from './files/objects.js'
import { exercise } from './files/scenario.js'
import { openLab } from './lab.js'
import { Gateway } from './realtime/gateway.js'

const lab = await openLab(
  [Attachments],
  [Objects, Catalog, Gateway, { provide: AttachmentNotices, useExisting: Gateway }],
)
const clients: WebSocket[] = []
const endpoint = lab.url.replace('http:', 'ws:') + '/events'
const Message = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready'), tenantId: z.uuid() }),
  z.object({ type: z.literal('attachment.added'), id: z.uuid(), ticketId: z.uuid() }).strict(),
])

async function open() {
  const client = new WebSocket(endpoint, { origin: 'http://127.0.0.1:15173' })
  clients.push(client)
  const events: string[] = []
  const acknowledgments: string[] = []
  client.on('message', (data) => {
    assert.ok(Buffer.isBuffer(data))
    const message = Message.parse(JSON.parse(data.toString('utf8')))
    if (message.type === 'ready') acknowledgments.push(message.tenantId)
    else events.push(message.id)
  })
  await once(client, 'open', { signal: AbortSignal.timeout(5000) })
  return {
    client,
    events,
    async join(token: string, tenantId: string) {
      const before = acknowledgments.length
      client.send(JSON.stringify({ token, tenantId }))
      const signal = AbortSignal.timeout(5000)
      while (acknowledgments.length === before) await once(client, 'message', { signal })
      assert.equal(acknowledgments.at(-1), tenantId)
    },
  }
}

try {
  const foreignPage = new WebSocket(endpoint, { origin: 'http://127.0.0.1:12345' })
  clients.push(foreignPage)
  await assert.rejects(once(foreignPage, 'open', { signal: AbortSignal.timeout(5000) }), /403/)
  const acme = await lab.tenant('acme')
  const nova = await lab.tenant('nova')
  const lin = await lab.actor('lin', acme)
  const bo = await lab.actor('bo', nova)
  const a = await open()
  const b = await open()
  const switcher = await open()
  const destination = process.argv.includes('--stay') ? acme : nova
  await a.join(lin.accessToken, acme)
  await b.join(bo.accessToken, nova)
  await switcher.join(lin.accessToken, acme)
  await switcher.join(lin.accessToken, destination)

  const denied = await open()
  const closed = once(denied.client, 'close', { signal: AbortSignal.timeout(5000) })
  denied.client.send(JSON.stringify({ token: bo.accessToken, tenantId: acme }))
  assert.equal((await closed)[0], 1008)

  await exercise(lab, async (fileId) => {
    // 同一个连接再次收到 ready，说明在它之前发送的推送都已读完。
    await a.join(lin.accessToken, acme)
    await b.join(bo.accessToken, nova)
    await switcher.join(lin.accessToken, destination)
    assert.deepEqual(a.events, [fileId])
    assert.deepEqual(b.events, [])
    assert.deepEqual(switcher.events, destination === acme ? [fileId] : [])
    console.log('推送数 Acme / Nova / ' + (destination === acme ? '留在 Acme' : '已切到 Nova'), [
      a.events.length,
      b.events.length,
      switcher.events.length,
    ])
  })
} finally {
  for (const client of clients) client.terminate()
  await lab.app.close()
}
