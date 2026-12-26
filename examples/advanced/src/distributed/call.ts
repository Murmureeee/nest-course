import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'

import { z } from 'zod'

import { Inbox } from './inbox.js'

const event = { ticketId: 'T-42', actor: 'Lin' }

if (!process.argv.includes('--http')) {
  const inbox = new Inbox()
  console.log('直接调用', inbox.save(event).text)
  console.log('收件箱', inbox.messages.length, '条')
} else {
  const slow = process.argv.includes('--slow')
  const bad = process.argv.includes('--bad')
  const child = fork(new URL('./receiver.js', import.meta.url), slow ? ['--slow'] : [])
  try {
    const ready: unknown[] = await once(child, 'message', { signal: AbortSignal.timeout(8000) })
    const url = z.url().parse(ready[0]) + '/notices'
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bad ? { id: event.ticketId } : event),
        signal: AbortSignal.timeout(500),
      })
      console.log('HTTP', response.status, await response.text())
      assert.equal(response.status, bad ? 400 : 201)
      assert.ok(!slow || bad)
    } catch (error) {
      if (!slow || !(error instanceof DOMException) || error.name !== 'TimeoutError') throw error
      console.log('调用方等了 500 ms，超时了')
    }
    const check = await fetch(url, { signal: AbortSignal.timeout(5000) })
    const messages = z.array(z.string()).parse(await check.json())
    console.log('收件箱', messages.length, '条')
    assert.deepEqual(messages, bad ? [] : [`${event.actor} 领取了 ${event.ticketId}`])
  } finally {
    if (child.connected) child.disconnect()
  }
}
