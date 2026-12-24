import { expect, it } from 'vitest'

import { capture, positions, dependencies, createDispatch } from '../starter/dependencies.ts'
import { decodeBudget, advance, affordable, policy, select } from '../starter/jobs.ts'

it('P31 区分语法、形状和数值界限', () => {
  expect(decodeBudget('{')).toBe('syntax')
  for (const value of [null, {}, [], { limit: '2' }, { limit: 0 }, { limit: 9 }, { limit: 2.5 }])
    expect(decodeBudget(JSON.stringify(value))).toBe('field')
  for (const limit of [1, 5, 8]) expect(decodeBudget(JSON.stringify({ limit }))).toBe(limit)
})
it('P32 原对象不变，保留执行者，拒绝非法跳转', () => {
  const start = { kind: 'start', worker: 'Lin' } as const
  const finish = { kind: 'finish', count: 9 } as const
  const waiting = Object.freeze({ state: 'waiting' } as const)
  const running = advance(waiting, start)
  expect(running).toEqual({ state: 'running', worker: 'Lin' })
  const done = advance(Object.freeze(running), finish)
  expect(done).toEqual({ state: 'done', worker: 'Lin', count: 9 })
  for (const job of [running, done]) expect(() => advance(job, start)).toThrow(Error)
  for (const job of [waiting, done]) expect(() => advance(job, finish)).toThrow(Error)
})
it('P33 跳过昂贵项，保持输入、顺序和身份', () => {
  const rows = Object.freeze(
    [4, 3, 1, 0].map((cost, i) => Object.freeze({ cost, label: 'job' + i })),
  )
  const out = affordable(rows, 5)
  expect(out.map((x) => x.label)).toEqual(['job0', 'job2', 'job3'])
  expect(out[1]).toBe(rows[2])
  expect(affordable(rows, 0)).toEqual([rows[3]])
  expect(affordable([], 1)).toEqual([])
})
it('P34 为每个故障给出唯一正确的动作', () => {
  expect(policy()).toEqual({ BUSY: 'later', REMOVED: 'stop', TIMEOUT: 'later' })
})
it('P35 同名键按身份区分，0 是有效值', () => {
  const a = Symbol('A'),
    b = Symbol('A')
  const map = new Map([
    [a, 0],
    [b, 7],
  ])
  expect(select(map, a)).toBe(0)
  expect(select(map, b)).toBe(7)
  expect(() => select(map, Symbol('A'))).toThrow(Error)
})
it('P36 构造位置去重排序，方法和其他目标不串用', () => {
  class First {}
  class Other {}
  for (const n of [10, 2, 10]) capture(First, undefined, n)
  capture(First, 'go', 1)
  capture(First, Symbol('m'), 3)
  expect(positions(First)).toEqual([2, 10])
  positions(First).pop()
  expect(positions(First)).toEqual([2, 10])
  expect(positions(Other)).toEqual([])
})
it('P37 只读自身元数据并隔离返回值', () => {
  class Parent {}
  class Child extends Parent {}
  Reflect.defineMetadata('design:paramtypes', [String, Number], Parent)
  expect(dependencies(Parent)).toEqual([String, Number])
  dependencies(Parent).reverse()
  expect(dependencies(Parent)).toEqual([String, Number])
  expect(dependencies(Child)).toEqual([])
})
it('P38 只记成功，隔离实例和编号，失败可重试', () => {
  const source = { read: (id: string) => (id === '0' ? undefined : 'box') }
  const sent: string[] = []
  let down = true
  const send = (value: string) => {
    if (down) throw new Error('offline')
    sent.push(value)
  }
  const deliver = createDispatch(source, send)
  expect(deliver('0')).toBe(false)
  expect(() => deliver('1')).toThrow('offline')
  down = false
  expect(deliver('1')).toBe(true)
  expect(deliver('1')).toBe(false)
  expect(deliver('2')).toBe(true)
  expect(createDispatch(source, send)('1')).toBe(true)
  expect(sent).toEqual(['box', 'box', 'box'])
})
