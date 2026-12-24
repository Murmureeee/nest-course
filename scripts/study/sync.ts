import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { storageKeys, lessons } from '../chapters.ts'
import {
  decodeJournal,
  ranks,
  readJournal,
  save,
  type Journal,
  type RecordEntry,
} from '../records.ts'
import { backup } from './local.ts'
import { git, gitInput } from './process.ts'

type Shared = Omit<RecordEntry, 'evidence'>
type Snapshot = Record<string, Shared>
const branch = 'refs/heads/student-progress'
function snapshot(journal: Journal): Snapshot {
  const output: Snapshot = {}
  for (const id of storageKeys) {
    const entry = journal[id]
    if (!entry) continue
    const { state, level, date } = entry
    if (
      (state === 'pass') !== level > 0 ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString() !== date
    )
      throw new Error('请检查章节等级和时间 ' + id)
    output[id] = { state, level, date }
  }
  return output
}
function parse(text: string): Snapshot {
  const raw: unknown = JSON.parse(text)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('同步档案格式不正确')
  const journal: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw) as [string, unknown][]) {
    if (
      !value ||
      typeof value !== 'object' ||
      Object.keys(value).some((k) => !['state', 'level', 'date'].includes(k))
    )
      throw new Error('未知同步字段')
    journal[key] = { ...value, evidence: '' }
  }
  return snapshot(decodeJournal(journal))
}
function same(a: Shared, b: Shared | undefined) {
  return a.level === b?.level && a.state === b.state && a.date === b.date
}
function merge(local: Snapshot, remote: Snapshot, base: Snapshot, choice?: 'local' | 'remote') {
  const merged: Snapshot = {}
  const conflicts: string[] = []
  for (const id of storageKeys) {
    const a = local[id],
      b = remote[id]
    if (!a && !b) continue
    if (!a || !b) {
      merged[id] = (a ?? b)!
      continue
    }
    if (a.state !== b.state) merged[id] = ranks[a.state] > ranks[b.state] ? a : b
    else if (a.level === b.level) merged[id] = a.date > b.date ? a : b
    else if (same(a, base[id])) merged[id] = b
    else if (same(b, base[id])) merged[id] = a
    else {
      if (!choice)
        conflicts.push(
          lessons.find((l) => l.storage === id)!.id + ' 本机 ' + a.level + ' / 远端 ' + b.level,
        )
      merged[id] = choice === 'remote' ? b : a
    }
  }
  return { merged, conflicts }
}

// An orphan history with one generated file. No checkout, staging or learner commits.
function publish(root: string, content: string, parent: string) {
  const blob = gitInput(root, content, 'hash-object', '-w', '--stdin')
  const tree = gitInput(root, '100644 blob ' + blob + '\tprogress.json\n', 'mktree')
  const commit = git(
    root,
    '-c',
    'user.name=Course Student',
    '-c',
    'user.email=student@localhost',
    'commit-tree',
    tree,
    ...(parent ? ['-p', parent] : []),
    '-m',
    'chore: sync chapter states',
  )
  git(root, 'push', '--no-follow-tags', 'origin', commit + ':' + branch)
}
export function syncProgress(dir: string, choice?: 'local' | 'remote') {
  const root = dirname(resolve(dir))
  const current = readJournal(dir)
  const local = snapshot(current)
  const baseline = join(dir, 'synced.json')
  const base = existsSync(baseline) ? parse(readFileSync(baseline, 'utf8')) : {}
  const head = git(root, 'ls-remote', '--heads', 'origin', branch).split(/\s/)[0] ?? ''
  let remote: Snapshot = {}
  if (head) {
    git(root, 'fetch', '--no-tags', 'origin', branch)
    if (git(root, 'ls-tree', '-r', '--name-only', head) !== 'progress.json')
      throw new Error('远端进度分支包含未知文件')
    remote = parse(git(root, 'show', head + ':progress.json'))
  } else if (Object.keys(base).length) throw new Error('远端进度分支缺失，请检查仓库和备份')
  const { merged, conflicts } = merge(local, remote, base, choice)
  if (conflicts.length) {
    backup(dir, current)
    const other = backup(dir, withLocalEvidence(remote, {}))
    throw new Error(
      '重考冲突 ' +
        conflicts.join('、') +
        '。两份记录已备份，远端副本 ' +
        other +
        '。核对后用 --resolve=local 或 --resolve=remote 选择全部冲突的来源',
    )
  }
  const data = JSON.stringify(merged, null, 2) + '\n'
  if (JSON.stringify(remote) !== JSON.stringify(merged)) publish(root, data, head)
  if (JSON.stringify(readJournal(dir)) !== JSON.stringify(current))
    throw new Error('同步时本机进度有变化，请重新同步')
  if (JSON.stringify(local) !== JSON.stringify(merged)) {
    backup(dir, current)
    save(withLocalEvidence(merged, current), dir)
  }
  writeFileSync(baseline + '.' + process.pid, data, { mode: 0o600 })
  renameSync(baseline + '.' + process.pid, baseline)
  return '已同步 ' + Object.keys(merged).length + ' 章。练习代码需单独提交与推送。'
}
function withLocalEvidence(source: Snapshot, journal: Journal) {
  const result: Journal = {}
  for (const [id, item] of Object.entries(source)) {
    const evidence = journal[id]?.evidence ?? ''
    result[id] = {
      ...item,
      evidence: evidence || (item.state === 'pass' ? '同步记录，原始证据保存在提交设备' : ''),
    }
  }
  return result
}
