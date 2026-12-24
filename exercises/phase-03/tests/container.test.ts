import { expect, it } from 'vitest'

import { createContainer } from '../starter/container.ts'

it('P39a 按需创建，重复解析保持同一引用，跨容器隔离', () => {
  let n = 0
  const defs = [{ token: 'clock', deps: [], build: () => ({ id: ++n }) }]
  const a = createContainer(defs),
    b = createContainer(defs)
  expect(n).toBe(0)
  const first = a.resolve('clock')
  expect(first).toEqual({ id: 1 })
  expect(a.resolve('clock')).toBe(first)
  expect(b.resolve('clock')).toEqual({ id: 2 })
  expect(n).toBe(2)
})
it('P39b 递归、共享叶子、参数顺序与同名符号', () => {
  class Root {}
  const a = Symbol('disk'),
    b = Symbol('disk')
  let n = 0
  const app = createContainer([
    { token: Root, deps: [b, a, 'clock'], build: (...args) => args },
    { token: a, deps: ['clock'], build: (c) => ['a', c] },
    { token: b, deps: ['clock'], build: (c) => ['b', c] },
    { token: 'clock', deps: [], build: () => ++n },
  ])
  expect(app.resolve(Root)).toEqual([['b', 1], ['a', 1], 1])
  expect(n).toBe(1)
})
it('P39c 缺失错误带根到缺口的完整路径', () => {
  class Report {}
  const app = createContainer([
    { token: Report, deps: ['mail'], build: () => 0 },
    { token: 'mail', deps: [Symbol('smtp')], build: () => 1 },
  ])
  expect(() => app.resolve(Report)).toThrow('missing: Report -> mail -> smtp')
})
it('P39d 多节点环与自环都包含回边', () => {
  const app = createContainer(
    ['root', 'A', 'B', 'self'].map((token, i) => ({
      token,
      deps: [['A', 'B', 'A', 'self'][i]!],
      build: () => 0,
    })),
  )
  expect(() => app.resolve('root')).toThrow('cycle: root -> A -> B -> A')
  expect(() => app.resolve('self')).toThrow('cycle: self -> self')
})
it('P39e 工厂的原错误不丢失，重试不留假环，缓存 undefined', () => {
  let n = 0
  const failure = new Error('offline')
  const app = createContainer([
    {
      token: 'zero',
      deps: [],
      build: () => {
        if (++n === 1) throw failure
        return undefined
      },
    },
  ])
  let actual: unknown
  try {
    app.resolve('zero')
  } catch (error) {
    actual = error
  }
  expect(actual).toBe(failure)
  expect(app.resolve('zero')).toBeUndefined()
  expect(app.resolve('zero')).toBeUndefined()
  expect(n).toBe(2)
})
