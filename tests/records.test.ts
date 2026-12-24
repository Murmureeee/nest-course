import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { it, expect } from 'vitest'

import { ids, lessons, fromCommand, route, phases } from '../scripts/chapters.ts'
import { decodeJournal, readJournal, record, save, summary } from '../scripts/records.ts'

it('阅读与验收独立，重读不会覆盖证据，公开摘要不包含笔记', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nest-course-journal-'))
  try {
    const read = record({}, '01.01', 'read')
    expect(summary(read)).toMatchObject({ read: 1, passed: 0, next: '01.02' })
    expect(() => record(read, '01.01', 'pass', 3)).toThrow()
    expect(() => record(read, '01.19', 'pass', 5, 'x')).toThrow()
    const pass = record(read, '01.01', 'pass', 3, 'private-evidence')
    save(record(pass, '01.01', 'read'), dir)
    expect(readJournal(dir)).toEqual(pass)
    expect(JSON.stringify(summary(pass))).not.toContain('private-evidence')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

it('从旧档接上 02.01，读完再补未通过的课，全部通过才复盘', () => {
  let log = {}
  const [first, second] = phases
  const completed = first!.lessons.length
  for (const row of first!.lessons) log = record(log, row.id, 'pass', 3, '旧证据')
  expect(summary(log)).toMatchObject({
    next: second!.lessons[0]!.id,
    read: completed,
    passed: completed,
  })
  const future = route.find((row) => !row.path)
  if (future) expect(() => record(log, future.id, 'read')).toThrow()
  for (const row of lessons.slice(completed)) {
    expect(summary(log).next).toBe(row.id)
    log = record(log, row.id, 'read')
  }
  expect(summary(log)).toMatchObject({
    next: second!.lessons[0]!.id,
    read: ids.length,
    passed: completed,
  })
  expect(() => record(log, '02.11', 'pass', 4, ' ')).toThrow()
  for (const row of second!.lessons) log = record(log, row.id, 'pass', 4, '下载证明')
  expect(summary(log).next).toBe(phases[2]!.lessons[0]!.id)
  for (const { id } of lessons.slice(completed + second!.lessons.length))
    log = record(log, id, 'pass', 3, '练习证明')
  expect(summary(log)).toMatchObject({ next: null, read: ids.length, passed: ids.length })
  expect(record(log, '02.11', 'read')).toEqual(log)
  expect(JSON.stringify(summary(log))).not.toMatch(/旧证据|下载证明/)
})

it('旧档与旧命令认内容，元数据不会继承工厂的分数', () => {
  const entry = {
    state: 'pass',
    level: 4,
    date: '2025-02-05T00:00:00.000Z',
    evidence: 'private-log',
  }
  for (const [storage, id, word] of [
    ['03.01', '03.07', 'unknown'],
    ['03.02', '03.08', '判别联合'],
    ['03.03', '03.09', '泛型'],
    ['03.04', '03.10', '映射类型'],
    ['03.05', '03.11', '类与实例'],
    ['03.06', '03.13', '装饰器'],
    ['03.07', '03.14', '元数据'],
    ['03.08', '03.12', '工厂'],
    ['03.09', '05.01', 'Mini IoC'],
  ] as const) {
    const log = decodeJournal({ [storage]: entry })
    const current = lessons.find((l) => l.id === id)!
    expect(current.title).toContain(word)
    expect(fromCommand(storage)).toBe(current)
    expect(fromCommand(current.command)).toBe(current)
    expect(summary(log).states.filter((s) => s.level > 0)).toEqual([
      { id, level: 4, state: 'pass' },
    ])
    expect(record(log, id, 'read')).toEqual(log)
    expect(summary(log).passed).toBe(1)
  }
})

it('新版第三阶段从第一个程序开始。旧版学完工厂不能给新手课记分', () => {
  const basic = phases[2]!.lessons.slice(0, 6)
  expect(basic.map((r) => r.path)).toEqual([
    '03/start',
    '03/values',
    '03/functions',
    '03/objects',
    '03/arrays',
    '03/unions',
  ])
  for (const row of lessons) expect(fromCommand(row.command)).toBe(row)
  for (const [old, current] of [
    ['03.01', '03.07'],
    ['03.06', '03.12'],
    ['03.07', '03.13'],
    ['03.08', '03.14'],
  ] as const) {
    expect(fromCommand('v2:' + old).id).toBe(current)
  }
  let log = {}
  for (const row of lessons.filter((r) => !basic.includes(r)))
    log = record(log, row.id, 'pass', 3, '旧课')
  expect(summary(log).next).toBe('03.01')
  for (const row of basic) {
    expect(summary(log).next).toBe(row.id)
    log = decodeJournal(record(log, fromCommand(row.command).id, 'read'))
  }
  expect(summary(log).passed).toBe(lessons.length - basic.length)
})
