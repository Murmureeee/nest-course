import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { ids, lesson, lessons, storageKeys } from './chapters.ts'
export const directory = fileURLToPath(new URL('../learning/', import.meta.url))
export { ids } from './chapters.ts'
export const ranks = { read: 1, practice: 2, pass: 3 } as const
export type State = keyof typeof ranks
export interface RecordEntry {
  state: State
  level: number
  evidence: string
  date: string
}
export type Journal = Record<string, RecordEntry>
function validState(s: unknown): s is State {
  return s === 'read' || s === 'practice' || s === 'pass'
}
function isEntry(v: unknown): v is RecordEntry {
  return (
    typeof v === 'object' &&
    v !== null &&
    'state' in v &&
    validState(v.state) &&
    'level' in v &&
    typeof v.level === 'number' &&
    Number.isInteger(v.level) &&
    v.level >= 0 &&
    v.level <= 5 &&
    'evidence' in v &&
    typeof v.evidence === 'string' &&
    'date' in v &&
    typeof v.date === 'string'
  )
}
export function readJournal(dir = directory): Journal {
  const file = join(dir, 'progress.json')
  if (!existsSync(file)) return {}
  return decodeJournal(JSON.parse(readFileSync(file, 'utf8')))
}
export function decodeJournal(raw: unknown): Journal {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('progress.json 需要是对象')
  const data: Journal = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!storageKeys.includes(key) || !isEntry(value))
      throw new Error('请先修复学习记录 ' + key + '，原文件已保留')
    data[key] = value
  }
  return data
}
export function record(
  journal: Journal,
  id: string,
  state: string,
  level = 0,
  evidence = '',
): Journal {
  if (!ids.includes(id) || !validState(state)) throw new Error('示例 pnpm learn 01.01 read')
  if (!Number.isInteger(level) || level < 0 || level > 5)
    throw new Error('等级必须为 0 到 5 的整数')
  if (state === 'pass' && (level === 0 || !evidence.trim()))
    throw new Error('验收需要等级和证据，如 pnpm learn 01.01 pass 3 "能解释 HTTP 404"')
  const key = lesson(id).storage
  const current = journal[key]
  if (current && ranks[current.state] > ranks[state]) return journal
  return {
    ...journal,
    [key]: {
      state,
      level: state === 'pass' ? level : 0,
      evidence: evidence.trim() || current?.evidence || '',
      date: new Date().toISOString(),
    },
  }
}
export function summary(journal: Journal) {
  const states = lessons.map(({ id, storage }) => ({
    id,
    state: journal[storage]?.state ?? 'unread',
    level: journal[storage]?.level ?? 0,
  }))
  return {
    states,
    read: states.filter((s) => s.state !== 'unread').length,
    passed: states.filter((s) => s.state === 'pass').length,
    next:
      states.find((s) => s.state === 'unread')?.id ??
      states.find((s) => s.state !== 'pass')?.id ??
      null,
  }
}
export function render(journal: Journal) {
  const report = summary(journal)
  return [
    '# 课程学习记录',
    '',
    '已读或已练 ' +
      report.read +
      '/' +
      ids.length +
      '，已验收 ' +
      report.passed +
      '/' +
      ids.length +
      '。建议继续 ' +
      (report.next ?? '阶段复盘') +
      '。',
    '',
    '| 章节 | 状态 | 掌握度 | 证据与待解决问题 |',
    '| --- | --- | --- | --- |',
    ...report.states.map(
      (s) =>
        '| ' +
        s.id +
        ' ' +
        lesson(s.id).title +
        ' | ' +
        s.state +
        ' | ' +
        s.level +
        ' | ' +
        (journal[lesson(s.id).storage]?.evidence ?? '')
          .replaceAll('|', '／')
          .replace(/[\r\n]/g, ' ') +
        ' |',
    ),
    '',
  ].join('\n')
}
export function save(journal: Journal, dir = directory) {
  mkdirSync(dir, { recursive: true })
  const file = join(dir, 'progress.json')
  const temp = file + '.' + process.pid + '.tmp'
  writeFileSync(temp, JSON.stringify(journal, null, 2) + '\n')
  renameSync(temp, file)
  writeFileSync(join(dir, 'current.md'), render(journal))
}
