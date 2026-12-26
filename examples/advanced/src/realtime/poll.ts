import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

import { startBoard } from './setup.js'

const board = await startBoard()
try {
  const idle = process.argv.includes('--idle')
  const waiting = board.read('/wait')
  const results: string[] = []
  for (let n = 1; n <= 3; n++) {
    const status = await board.read()
    console.log('轮询', n, status)
    results.push(status)
    if (n === 2 && !idle) await board.claim()
    if (n < 3) await delay(150)
  }
  const last = await waiting
  console.log('长轮询 1', last)
  const expected = idle ? 'open' : 'in_progress'
  assert.deepEqual(results, ['open', 'open', expected])
  assert.equal(last, expected)
} finally {
  await board.app.close()
}
