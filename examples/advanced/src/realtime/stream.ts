import assert from 'node:assert/strict'

import { z } from 'zod'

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
  let rest = ''
  async function next() {
    for (;;) {
      const end = rest.indexOf('\n')
      if (end === -1) {
        const { done, value } = await reader.read()
        if (done) throw new Error('事件流已经结束')
        rest += value
        continue
      }
      const line = rest.slice(0, end).trimEnd()
      rest = rest.slice(end + 1)
      if (line.startsWith('data:')) {
        return z
          .object({ type: z.string(), ticketId: z.uuid().optional() })
          .parse(JSON.parse(line.slice(5)))
      }
    }
  }
  assert.deepEqual(await next(), { type: 'ready' })
  return { next, close: () => reader.cancel() }
}
