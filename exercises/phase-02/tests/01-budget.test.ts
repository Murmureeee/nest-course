import { setImmediate as turn } from 'node:timers/promises'

import { expect, it } from 'vitest'

import { runBatch } from '../starter/budget.ts'

function gate() {
  let release!: (value: number) => void
  const wait = new Promise<number>((resolve) => {
    release = resolve
  })
  return { wait, release }
}
it('同时两项，后发先至时立即补位，按输入顺序返回', async () => {
  const a = gate(),
    b = gate()
  const started: string[] = []
  const result = runBatch(
    [
      () => {
        started.push('A')
        return a.wait
      },
      () => {
        started.push('B')
        return b.wait
      },
      async () => {
        started.push('C')
        return 3
      },
    ],
    2,
  )
  const done = result.catch((error: unknown) => error)
  await turn()
  const before = started.slice()
  b.release(2)
  await turn()
  const after = started.slice()
  a.release(1)
  expect(await done).toEqual([1, 2, 3])
  expect(before).toEqual(['A', 'B'])
  expect(after).toEqual(['A', 'B', 'C'])
})
it('空输入可完成，非法预算不能触发副作用', async () => {
  expect(await runBatch([], 1)).toEqual([])
  let writes = 0
  for (const limit of [0, -1, 1.5, NaN, Infinity])
    await expect(runBatch([async () => ++writes], limit)).rejects.toBeInstanceOf(RangeError)
  expect(writes).toBe(0)
})
it('第一次拒绝后停止派发，等待已开始的任务收尾，保留原错误', async () => {
  const blocker = gate(),
    failure = new Error('日报缺失')
  const events: string[] = []
  const result = runBatch(
    [
      () => blocker.wait,
      async () => {
        throw failure
      },
      async () => {
        events.push('extra')
        return 3
      },
    ],
    2,
  ).catch((error: unknown) => {
    events.push('rejected')
    return error
  })
  await turn()
  const before = events.slice()
  blocker.release(1)
  expect(await result).toBe(failure)
  expect(before).toEqual([])
  expect(events).toEqual(['rejected'])
})
