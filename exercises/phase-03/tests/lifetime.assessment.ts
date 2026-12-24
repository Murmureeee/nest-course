import { expect, it } from 'vitest'

import { createContainer } from '../starter/container.ts'

it('A31 同一工厂的两个临时参数分别创建，底层单例仍共享', () => {
  let seq = 0,
    clock = 0
  const app = createContainer([
    { token: 'job', deps: ['stamp', 'stamp'], transient: true, build: (...values) => values },
    { token: 'stamp', deps: ['clock'], transient: true, build: (c) => [c, ++seq] },
    { token: 'clock', deps: [], build: () => ++clock },
  ])
  expect(app.resolve('job')).toEqual([
    [1, 1],
    [1, 2],
  ])
  expect(app.resolve('job')).toEqual([
    [1, 3],
    [1, 4],
  ])
})
it('A32 默认单例保留初次拿到的临时值，临时环仍拒绝', () => {
  let n = 0
  const app = createContainer([
    { token: 'root', deps: ['seq'], build: (v) => v },
    { token: 'seq', deps: [], transient: true, build: () => ++n },
    { token: 'x', deps: ['x'], transient: true, build: () => 0 },
  ])
  expect(app.resolve('root')).toBe(1)
  expect(app.resolve('seq')).toBe(2)
  expect(app.resolve('root')).toBe(1)
  expect(() => app.resolve('x')).toThrow('cycle: x -> x')
})
