import { expect, it } from 'vitest'

import { createDispatch } from '../starter/dependencies.ts'

const source = { read: (id: string) => id + '@example.org' }

it('A33 发送中再次投递同一任务不会多发，另一编号仍能投递', () => {
  const sent: string[] = []
  const nested: boolean[] = []
  const deliver: (id: string) => boolean = createDispatch(source, (address) => {
    sent.push(address)
    if (sent.length === 1) {
      nested.push(deliver('a'))
      nested.push(deliver('b'))
    }
  })
  expect(deliver('a')).toBe(true)
  expect(nested).toEqual([false, true])
  expect(sent).toEqual(['a@example.org', 'b@example.org'])
  expect(deliver('b')).toBe(false)
})

it('A34 发送中重入后抛错，保留原错并允许重试，不影响另一个实例', () => {
  const failure = new Error('offline')
  const other = createDispatch(source, () => {})
  let tries = 0
  const nested: boolean[] = []
  const deliver: (id: string) => boolean = createDispatch(source, () => {
    if (++tries === 1) {
      nested.push(deliver('a'), other('a'))
      throw failure
    }
  })
  let caught: unknown
  try {
    deliver('a')
  } catch (error) {
    caught = error
  }
  expect(caught).toBe(failure)
  expect(nested).toEqual([false, true])
  expect(deliver('a')).toBe(true)
  expect(deliver('a')).toBe(false)
  expect(tries).toBe(2)
})
