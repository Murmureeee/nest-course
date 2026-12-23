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
