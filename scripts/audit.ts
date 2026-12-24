import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

import { lesson, lessons, route } from './chapters.ts'
import { templates } from './study/local.ts'

// 验收命令和选择词按任务出现的位置生效，不能提前引用后面的题目。
const commands = (source: string) => source.match(/pnpm (?:practice|assess)(?::[a-z-]+)?/g) ?? []
export function checkAssessment(at: string, source: string) {
  lesson(at)
  const allowed = templates().filter((t) => t.at <= at)
  const available = new Set(allowed.flatMap((t) => commands(t.body)))
  const selectors = new Set(allowed.flatMap((t) => t.selectors))
  for (const line of source.split('\n')) {
    for (const command of commands(line)) {
      if (!available.has(command)) throw new Error('考核超前或未绑定 ' + at + ' ' + command)
    }
    for (const [, target] of line.matchAll(/\]\(\.\.\/courses\/([\w/-]+)\.md/g)) {
      const row = lessons.find((r) => r.path === target)
      if (!row || (row.id > at && !/(?:接着读|下一课|下一阶段|下一站)/.test(line)))
        throw new Error('考核超前 ' + at + ' ' + target)
    }
    for (const name of line.match(/\b(?:P\d{2,3}[a-e]?|A\d\d)\b/g) ?? []) {
      if (!selectors.has(name)) throw new Error('考核超前或未绑定 ' + at + ' ' + name)
    }
  }
}

// 从实际 HTML 验证本地目标，包含文件名、部署前缀和片段。
export function brokenLinks(pages: Map<string, string>, base: string) {
  const issues = new Set<string>()
  const origin = 'https://course.invalid'
  const anchors = new Map(
    [...pages].map(([file, html]) => [
      file,
      new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])),
    ]),
  )
  for (const [from, html] of pages) {
    for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
      const url = new URL(href!, origin + from)
      if (url.origin !== origin) continue
      const path =
        decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '')
      const hash = decodeURIComponent(url.hash.slice(1))
      if (!path.startsWith(base) || !pages.has(path) || (hash && !anchors.get(path)?.has(hash)))
        issues.add(from + ' → ' + href)
    }
  }
  return [...issues]
}
export function checkOutput(root: string, base: string) {
  const html = new Map<string, string>()
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.html')) continue
    const full = join(root, file)
    html.set(base + relative(root, full).split(sep).join('/'), readFileSync(full, 'utf8'))
  }
  if (html.size < lessons.length) throw new Error('站点构建不完整')
  const bad = brokenLinks(html, base)
  if (bad.length) throw new Error('失效链接\n' + bad.join('\n'))
  return html.size
}

// 试稿只给编辑定位问题，不把词频或段落数量当作学习效果。
export function checkDraft(id: string, source: string) {
  const row = route.find((r) => r.id === id)
  if (!row) throw new Error('大纲中没有 ' + id)
  const visible = source.replaceAll('\r', '').replace(/::: details[\s\S]*?\n:::/g, '')
  const [first, gap, question, after, opening] = visible.split('\n')
  const notes: string[] = []
  if (first !== '# ' + row.id + ' ' + row.heading || visible.match(/^# /gm)?.length !== 1)
    notes.push('主标题只写课号和知识点')
  const subtitle = question?.match(/^[*]{2}([^*]+)[*]{2}$/)?.[1]
  if (
    gap !== '' ||
    !subtitle?.trim() ||
    after !== '' ||
    (row.subtitle && subtitle !== row.subtitle)
  )
    notes.push('主标题下空一行，用 **问题或任务** 标记副标题，与开放大纲对应')
  if (opening === '---') notes.push('副标题由站点添加左侧竖线，去掉正文前的水平分隔线')
  if (/本课目标|掌握以下|学习目标/.test(visible.slice(0, 180)))
    notes.push('遮住后文，用一个具体故障说明概念的用途')
  if (!/(?:```|<<<|`[^`]*\([^`]*\)[^`]*`)/.test(visible))
    notes.push('没有定位到决定行为的代码或可操作示范')
  if (!/先猜|预测|会.*[吗？]|哪.+[？?]/.test(visible)) notes.push('缺少可被反例推翻的预测')
  if (!/换|只改|去掉|再试|重复|独立|合上/.test(visible))
    notes.push('未找到新输入或独立任务，试着撤掉提示再做一次')
  for (const [, target] of visible.matchAll(/\]\(\.\.\/(\d\d\/[\w-]+)\.md/g)) {
    if (!lessons.some((r) => r.path === target && r.id < id))
      notes.push('正文依赖未知或未来页面 ' + target)
  }
  return notes
}
if (import.meta.main) {
  const [, , id, file] = process.argv
  if (!id || !file) throw new Error('用法 pnpm review:lesson 课号 试稿路径')
  const notes = checkDraft(id, readFileSync(file, 'utf8'))
  const i = route.findIndex((r) => r.id === id)
  for (const row of route.slice(Math.max(0, i - 1), i + 2))
    console.log(row.id, row.title, row.result)
  if (notes.length) {
    console.error(notes.join('\n'))
    process.exitCode = 1
  } else console.log('未发现上述结构问题。仍需遮住后文连读、执行实验和检查迁移题。')
}
