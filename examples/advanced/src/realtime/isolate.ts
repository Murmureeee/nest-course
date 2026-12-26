import assert from 'node:assert/strict'
import { once } from 'node:events'

import { WebSocket } from 'ws'

import { startBoard } from './setup.js'
import { connect } from './socket.js'

const board = await startBoard()
const clients: WebSocket[] = []
async function window() {
  const session = await connect(board.url)
  clients.push(session.client)
  return session
}
const timeout = () => ({ signal: AbortSignal.timeout(5000) })

try {
  const { lin, acme, ticket } = board
  const nova = await board.tenant('nova')
  const bo = await board.actor('bo', nova)
  const foreign = new WebSocket(board.url.replace('http:', 'ws:') + '/events', {
    origin: 'http://127.0.0.1:12345',
  })
  clients.push(foreign)
  await assert.rejects(once(foreign, 'open', timeout()), /403/)

  const early = await window()
  const refused = once(early.client, 'close', timeout())
  early.client.send(JSON.stringify({ type: 'status', ticketId: ticket.id }))
  assert.equal((await refused)[0], 1008)
  console.log('未订阅就查询 1008')

  const denied = await window()
  const closed = once(denied.client, 'close', timeout())
  denied.client.send(JSON.stringify({ token: bo.accessToken, tenantId: acme }))
  assert.equal((await closed)[0], 1008)
  console.log('未许可的网页 403，非成员订阅 1008')

  const a = await window()
  const b = await window()
  const c = await window()
  const destination = process.argv.includes('--stay') ? acme : nova
  await a.join(lin.accessToken, acme)
  await b.join(bo.accessToken, nova)
  await c.join(lin.accessToken, acme)
  await c.join(lin.accessToken, destination)

  const offline = await window()
  await offline.join(lin.accessToken, acme)
  assert.equal(await offline.status(ticket.id), 'open')
  const disconnected = once(offline.client, 'close', timeout())
  offline.client.close()
  await disconnected
  await board.claim()

  // 再收一次 ready，确保在它之前发出的消息都已经读完。
  await a.join(lin.accessToken, acme)
  await b.join(bo.accessToken, nova)
  await c.join(lin.accessToken, destination)
  assert.deepEqual(a.events, [ticket.id])
  assert.deepEqual(b.events, [])
  assert.deepEqual(c.events, destination === acme ? [ticket.id] : [])
  console.log('A / B / C 收到', [a.events.length, b.events.length, c.events.length])

  const reconnected = await window()
  await reconnected.join(lin.accessToken, acme)
  const current = await reconnected.status(ticket.id)
  assert.deepEqual(offline.events, [])
  assert.deepEqual(reconnected.events, [])
  assert.equal(current, 'in_progress')
  console.log('重连后收到旧提醒', reconnected.events.length, '条，补查结果', current)
} finally {
  for (const client of clients) client.terminate()
  await board.app.close()
}
