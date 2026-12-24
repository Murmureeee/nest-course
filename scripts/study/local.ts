import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { lessons, phases } from '../chapters.ts'
import { decodeJournal, directory, readJournal, save, type Journal } from '../records.ts'

export function backup(dir = directory, journal: Journal = readJournal(dir)) {
  const folder = join(dir, 'backups')
  mkdirSync(folder, { recursive: true })
  const path = join(
    folder,
    new Date().toISOString().replaceAll(':', '-') + '-' + randomUUID() + '.json',
  )
  writeFileSync(path, JSON.stringify(journal, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  return path
}
export function restore(path: string) {
  const journal = decodeJournal(JSON.parse(readFileSync(path, 'utf8')))
  const previous = backup()
  save(journal)
  return previous
}

export function templates() {
  const numbers = lessons.flatMap((row) => row.tasks)
  const done = new Set<string>()
  return numbers.map((number) => {
    const id = 'COURSE-' + number
    const source = readFileSync(
      new URL('../../tickets/' + id + '.md', import.meta.url),
      'utf8',
    ).replaceAll('\r', '')
    const title = source.split('\n')[0]?.slice(2)
    if (!title?.startsWith(id + ' ')) throw new Error('请检查任务 ' + id)
    const [details, method] = source.split('## 验收方法')
    const [behavior, blocked] = details?.split('## 前置任务') ?? []
    if (!behavior || !blocked || !method) throw new Error('缺少验收方法 ' + id)
    const labels = Array.from(
      behavior.matchAll(/`((?:owner|area|type):[a-z-]+)`/g),
      (match) => match[1]!,
    )
    const dependencies: string[] = []
    for (const [, dependency] of blocked.matchAll(/\[(COURSE-\d{3})/g)) {
      if (!dependency) continue
      if (!numbers.includes(dependency.slice(7))) throw new Error('任务未绑定 ' + dependency)
      if (!done.has(dependency) || dependencies.includes(dependency))
        throw new Error('任务依赖重复或超前 ' + dependency)
      dependencies.push(dependency)
    }
    done.add(id)
    const selectors = method.match(/^选择词　(.+)$/m)?.[1]?.split(' ') ?? []
    const stage = phases.find((p) => behavior.includes('**里程碑**　M' + p.id))
    const row = lessons.find((r) => r.tasks.includes(number))!
    if (!stage || !row.id.startsWith(stage.id + '.')) throw new Error('请检查里程碑 ' + id)
    return {
      id,
      phase: stage.id,
      at: row.id,
      milestone: 'M' + stage.id + ' ' + stage.title,
      title,
      labels,
      dependencies,
      selectors,
      body:
        '## 交付行为' + behavior.split('## 交付行为')[1] + '## 验收方法' + method.split('[返回')[0],
    }
  })
}
