import assert from 'node:assert/strict'

import { startBoard } from './setup.js'
import { connect } from './socket.js'
import { stream } from './stream.js'

const board = await startBoard()
const useSse = process.argv.includes('--sse')
const useWs = process.argv.includes('--ws')
const late = process.argv.includes('--late')
let feed: Awaited<ReturnType<typeof stream>> | undefined
let socket: Awaited<ReturnType<typeof connect>> | undefined

try {
  const id = board.ticket.id
  if (late) await board.claim()
  if (useSse) {
    feed = await stream(board)
    console.log('SSE ready，查到', await board.read())
  }
  if (useWs) {
    socket = await connect(board.url)
    await socket.join(board.lin.accessToken, board.acme)
    console.log('WebSocket ready，双向查询', await socket.status(id))
  }
  if (late) {
    console.log('订阅前已经领取，补查当前状态', await board.read())
  } else {
    await board.claim()
    if (feed) {
      const event = await feed.next()
      assert.deepEqual(event, { type: 'ticket.claimed', ticketId: id })
      console.log('SSE 收到', event.type, 'HTTP 查询', await board.read())
    }
    if (socket) {
      const status = await socket.status(id)
      assert.equal(status, 'in_progress')
      assert.deepEqual(socket.events, [id])
      console.log('WebSocket 收到 ticket.claimed，双向查询', status)
    }
  }
  assert.equal(await board.read(), 'in_progress')
  assert.equal((await board.lin.post(board.path + '/claim')).status, 409)
  if (feed && socket) console.log('同一张工单，领取成功 1 次')
} finally {
  socket?.client.terminate()
  await feed?.close()
  await board.app.close()
}
