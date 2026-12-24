import { readdirSync, readFileSync } from 'node:fs'

// 课号是本版阅读位置。已分发的存储键与链接永久跟随原内容。
export const bookmarks: Record<string, string> = {
  '03.06': '03/decorators',
  '03.07': '03/metadata',
  '03.08': '03/factory',
  '03.09': '05/01',
}
// 第二版的三个命令按当时的课号指向第一版内容键。
const secondEdition = new Map([
  ['03.06', '03.08'],
  ['03.07', '03.06'],
  ['03.08', '03.07'],
])
const lessonNames: Record<string, string> = {
  '04/02': 'Fastify 路由',
  '04/05': 'Zod 请求校验',
  '04/10': '输出与 OpenAPI',
}
const previous = new Map(Object.entries(bookmarks).map(([key, path]) => [path, key]))
const contentKey = (path: string) => previous.get(path) ?? path.replace('/', '.')
const number = (n: number) => String(n).padStart(2, '0')
export function parseStage(source: string) {
  const [, id, title] = source.match(/^# (\d\d) (.+)$/m) ?? []
  const goal = source.match(/^\*\*交付成果\*\*　(.+)$/m)?.[1]
  if (!id || !title || !goal) throw new Error('缺少阶段名称或成果')
  const table = source.split('## 章节与练习')[1]?.split('## ')[0] ?? ''
  const rows = table
    .trim()
    .split('\n')
    .slice(2)
    .map((line) => {
      const [, label, result, needs, meta] = line.split('|').map((s) => s.trim())
      const [, key, topic, path] =
        label?.match(/^\[?(\d\d\.\d\d) ([^\]]+)(?:\]\(\.\.\/courses\/([\w/-]+)\.md\))?$/) ?? []
      if (
        !key ||
        !topic ||
        !result ||
        !needs ||
        meta === undefined ||
        label?.startsWith('[') !== Boolean(path) ||
        (!path && !/规划|选读/.test(topic))
      )
        throw new Error('大纲行或链接有误 ' + line)
      const title = topic.replace(/（规划）$/, '')
      const [heading, subtitle, extra] = title.split(' · ')
      if (!heading || (path && !subtitle) || extra !== undefined)
        throw new Error('大纲需区分知识点与本课问题 ' + key)
      const storage = path ? contentKey(path) : ''
      const tasks = meta.match(/^<!-- tasks ([\d ]+) -->$/)?.[1]?.split(' ') ?? []
      if (meta && !tasks.length) throw new Error('任务格式有误 ' + line)
      return {
        id: key,
        title,
        heading,
        subtitle,
        shortTitle: lessonNames[path ?? ''] ?? heading,
        result,
        requires: needs === '起点' ? [] : needs.split(' '),
        path,
        link: path ? '/courses/' + path : '/roadmap/' + id,
        storage,
        tasks,
        command: id === '03' ? 'v3:' + key : key,
      }
    })
  if (!rows.length) throw new Error('缺少课程 ' + id)
  const lessons = rows.filter((r) => r.path)
  return {
    id,
    title,
    goal,
    rows,
    lessons,
    partial: lessons.length > 0 && lessons.length < rows.length,
  }
}
export type Stage = ReturnType<typeof parseStage>
export function validateRoute(stages: Stage[]) {
  const seen = new Set<string>(),
    keys = new Set<string>(),
    tasks = new Set<string>()
  const optional = new Set<string>()
  let planning = false
  for (const [i, stage] of stages.entries()) {
    if (stage.id !== number(i + 1)) throw new Error('阶段顺序 ' + stage.id)
    for (const [j, row] of stage.rows.entries()) {
      if (row.id !== stage.id + '.' + number(j + 1)) throw new Error('倒序或跳课 ' + row.id)
      if (seen.size && !row.requires.length) throw new Error('缺少前置 ' + row.id)
      for (const need of row.requires)
        if (!seen.has(need)) throw new Error(row.id + ' 未学前置 ' + need)
      if (row.title.includes('选读')) optional.add(row.id)
      else if (row.requires.some((id) => optional.has(id)))
        throw new Error('必修依赖选读 ' + row.id)
      seen.add(row.id)
      if (!row.path) planning = true
      if (planning && (row.path || row.tasks.length)) throw new Error('未开放或跳课 ' + row.id)
      if (row.path) {
        if (
          row.storage !== contentKey(row.path) ||
          keys.has(row.storage) ||
          !row.path.startsWith(stage.id + '/')
        )
          throw new Error('内容身份冲突 ' + row.id)
        keys.add(row.storage)
      }
      for (const task of row.tasks) {
        if (tasks.has(task)) throw new Error('任务重复 ' + task)
        tasks.add(task)
      }
    }
  }
}
const root = new URL('../docs/roadmap/', import.meta.url)
export const stages = readdirSync(root)
  .filter((f) => /^\d\d\.md$/.test(f))
  .sort()
  .map((f) => {
    const stage = parseStage(readFileSync(new URL(f, root), 'utf8').replaceAll('\r', ''))
    if (f !== stage.id + '.md') throw new Error('阶段文件错位 ' + f)
    return stage
  })
validateRoute(stages)
export const phases = stages.filter((p) => p.lessons.length)
export const route = stages.flatMap((p) => p.rows)
export const lessons = phases.flatMap((p) => p.lessons)
export const ids = lessons.map((l) => l.id)
export const storageKeys = lessons.map((l) => l.storage)
export function lesson(id: string) {
  const row = lessons.find((l) => l.id === id)
  if (!row) throw new Error('未开放课号 ' + id)
  return row
}
export function fromCommand(input: string) {
  if (input.startsWith('v3:')) return lesson(input.slice(3))
  const raw = input.replace(/^v[12]:/, '')
  if (!/^03\.0[1-9]$/.test(raw)) return lesson(raw)
  const key = input.startsWith('v2:') ? (secondEdition.get(raw) ?? raw) : raw
  const found = lessons.find((l) => l.storage === key)
  if (!found) throw new Error('未知旧课号 ' + key)
  if (found.id !== raw)
    console.warn('旧命令对应 ' + found.id + ' ' + found.title + '。新版请用课末命令。')
  return found
}
