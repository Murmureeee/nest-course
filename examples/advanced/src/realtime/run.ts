import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'

import { WebSocket } from 'ws'
import { z } from 'zod'

import { openLab } from '../lab.js'
import { Attachments } from './attachments.js'
import { Gateway } from './gateway.js'
import { Objects } from './objects.js'

const lab = await openLab([Attachments], [Objects, Gateway])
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

const objects = lab.app.get(Objects)
let key: string | undefined
try {
  await objects.prepare()
  const foreignPage = new WebSocket(endpoint, { origin: 'http://127.0.0.1:12345' })
  clients.push(foreignPage)
  await assert.rejects(once(foreignPage, 'open', { signal: AbortSignal.timeout(5000) }), /403/)
  const acme = await lab.tenant('acme')
  const nova = await lab.tenant('nova')
  const lin = await lab.actor('lin', acme)
  const bo = await lab.actor('bo', nova)
  const ticket = await lab.ticket(lin, '等待截图')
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

  const createPath = '/api/tickets/' + ticket.id + '/attachments'
  assert.equal((await bo.post(createPath)).status, 404)
  const start = await lin.post(createPath)
  assert.equal(start.status, 201)
  const file = z.object({ id: z.uuid(), url: z.url() }).parse(await start.json())
  key = [acme, ticket.id, file.id].join('/')
  const path = '/api/attachments/' + file.id
  const premature = await lin.post(path + '/confirm')
  assert.equal(premature.status, 409)
  assert.equal((await lin.post(path + '/download')).status, 404)

  const body = '工单截图的替身'
  const put = () => fetch(file.url, { method: 'PUT', headers: { 'if-none-match': '*' }, body })
  const upload = await put()
  assert.equal(upload.status, 200)
  const overwrite = await put()
  assert.equal(overwrite.status, 412)
  const confirmed = await lin.post(path + '/confirm')
  assert.equal(confirmed.status, 200)
  assert.equal((await lin.post(path + '/confirm')).status, 409)
  console.log('提前确认、上传、覆盖、正式确认', [
    premature.status,
    upload.status,
    overwrite.status,
    confirmed.status,
  ])

  // 同一个连接再次收到 ready，说明在它之前发送的推送都已读完。
  await a.join(lin.accessToken, acme)
  await b.join(bo.accessToken, nova)
  await switcher.join(lin.accessToken, destination)
  assert.deepEqual(a.events, [file.id])
  assert.deepEqual(b.events, [])
  assert.deepEqual(switcher.events, destination === acme ? [file.id] : [])
  console.log('推送数 Acme / Nova / ' + (destination === acme ? '留在 Acme' : '已切到 Nova'), [
    a.events.length,
    b.events.length,
    switcher.events.length,
  ])

  const foreign = await bo.post(path + '/download')
  assert.equal(foreign.status, 404)
  const ready = await lin.post(path + '/download')
  assert.equal(ready.status, 200)
  const { url } = z.object({ url: z.url() }).parse(await ready.json())
  const first = await fetch(url)
  assert.equal(first.status, 200)
  assert.equal(await first.text(), body)
  const direct = await fetch(url.split('?')[0] ?? '')
  assert.equal(direct.status, 403)
  await wait(3500)
  const late = await fetch(url)
  assert.equal(late.status, 403)
  console.log('跨公司申请、有效链接、无签名、原链接过期', [
    foreign.status,
    first.status,
    direct.status,
    late.status,
  ])
} finally {
  for (const client of clients) client.terminate()
  try {
    if (key) await objects.remove(key)
  } finally {
    await lab.app.close()
  }
}
