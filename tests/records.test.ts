import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { it, expect } from 'vitest'

import { readJournal, record, save, summary } from '../scripts/records.ts'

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
  for (let n = 1; n <= 12; n++)
    log = record(log, '01.' + String(n).padStart(2, '0'), 'pass', 3, '旧证据')
  expect(summary(log)).toMatchObject({ next: '02.01', read: 12, passed: 12 })
  for (let n = 1; n <= 11; n++) log = record(log, '02.' + String(n).padStart(2, '0'), 'read')
  expect(summary(log)).toMatchObject({ next: '03.01', read: 23, passed: 12 })
  expect(() => record(log, '02.12', 'read')).toThrow()
  expect(() => record(log, '05.01', 'read')).toThrow()
  for (let n = 1; n <= 8; n++) log = record(log, '03.0' + n, 'read')
  expect(summary(log).next).toBe('04.01')
  for (let n = 1; n <= 10; n++) log = record(log, '04.' + String(n).padStart(2, '0'), 'read')
  expect(summary(log).next).toBe('03.09')
  log = record(log, '03.09', 'read')
  expect(summary(log)).toMatchObject({ next: '02.01', read: 42, passed: 12 })
  expect(() => record(log, '02.11', 'pass', 4, ' ')).toThrow()
  for (let n = 1; n <= 11; n++)
    log = record(log, '02.' + String(n).padStart(2, '0'), 'pass', 4, '下载证明')
  expect(summary(log).next).toBe('03.01')
  for (const { id } of summary(log).states.slice(23)) log = record(log, id, 'pass', 3, '练习证明')
  expect(summary(log)).toMatchObject({ next: null, read: 42, passed: 42 })
  expect(record(log, '02.11', 'read')).toEqual(log)
  expect(JSON.stringify(summary(log))).not.toMatch(/旧证据|下载证明/)
})
