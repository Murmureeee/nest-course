import assert from 'node:assert/strict'

import { z } from 'zod'

import { makeInbox } from './frames.js'
import type { Demo } from './setup.js'

// 只解析本练习产生的单行 JSON data，保留上次尚未读完的半条消息。
export async function stream(board: Demo) {
  const response = await fetch(board.url + board.path + '/events', {
    headers: board.lin.headers,
    signal: AbortSignal.timeout(8000),
  })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /text\/event-stream/)
  assert.ok(response.body)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  const inbox = makeInbox()
  async function next() {
    for (;;) {
      const data = inbox.take()
      if (data !== undefined) {
        return z.object({ type: z.string(), ticketId: z.uuid().optional() }).parse(JSON.parse(data))
      }
      const { done, value } = await reader.read()
      if (done) throw new Error('事件流已经结束')
      inbox.push(value)
    }
  }
  assert.deepEqual(await next(), { type: 'ready' })
  return { next, close: () => reader.cancel() }
}
