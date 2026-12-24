import { api, pages } from './github.ts'
import { templates } from './local.ts'

type Task = ReturnType<typeof templates>[number]
interface Identity {
  title: string
  body: string | null
  pull_request?: unknown
}
interface Issue extends Identity {
  id: number
  node_id: string
  number: number
  state: string
  html_url: string
}
export interface Entry {
  task: Task
  issue: Issue
}
const labels = [
  ['owner:learner', '1D4ED8', '学习者独立编码和自查'],
  ['owner:pair', '6D28D9', '学习者独立自评，可邀请同伴或导师复核'],
  ['type:practice', '15803D', '通过公开行为验收的独立练习'],
  ['type:assessment', 'B45309', '结合新需求、排错、答辩的阶段考核'],
  ['area:node', '236831', 'Node.js 运行时、并发与流'],
  ['area:http', '0E7490', 'HTTP 资源、分页、请求与错误契约'],
  ['area:curriculum', 'A21CAF', '教材、学习成果与考核'],
] as const
function marker(id: string) {
  return '<!-- nest-course: ' + id + ' -->'
}
export function findIssue<T extends Identity>(issues: T[], id: string) {
  const matches = issues.filter(
    (row) =>
      !row.pull_request &&
      (row.title.startsWith('[' + id + ']') ||
        row.title.startsWith(id + ' ') ||
        row.body?.includes(marker(id))),
  )
  if (matches.length > 1) throw new Error('多个同编号任务，请先核对 ' + id)
  return matches[0]
}
export function issueBody(task: Task, base: string) {
  const details = task.body.replaceAll('](../docs/', '](' + base + '/docs/')
  return [
    marker(task.id),
    details.trim(),
    '[任务定义](' +
      base +
      '/tickets/' +
      task.id +
      '.md) · [阶段 ' +
      task.phase +
      '](' +
      base +
      '/docs/roadmap/' +
      task.phase +
      '.md) · [评分表](' +
      base +
      '/docs/assessments/phase-' +
      task.phase +
      '.md)',
    '独立自评后手动更新任务。个人成绩、原始请求和证据只放本机。',
  ].join('\n\n')
}
export function createIssues(repo: string) {
  const root = 'repos/' + repo
  const tasks = templates()
  const issues = pages<Issue>(root + '/issues?state=all')
  const known = tasks.map((t) => findIssue(issues, t.id))
  const { sha } = api<{ sha: string }>(root + '/commits/main')
  const base = 'https://github.com/' + repo + '/blob/' + sha
  const existing = pages<{ name: string }>(root + '/labels')
  for (const [name, color, description] of labels) {
    if (!existing.some((label) => label.name === name))
      api(root + '/labels', { name, color, description })
  }
  const milestones = pages<{ title: string; number: number }>(root + '/milestones?state=all')
  const entries: Entry[] = []
  for (const [index, task] of tasks.entries()) {
    const title = task.milestone
    let milestone = milestones.find((m) => m.title === title)
    if (!milestone) {
      milestone = api<{ title: string; number: number }>(root + '/milestones', {
        title,
        description: '独立练习与自评。按个人学习节奏安排。',
      })
      milestones.push(milestone)
    }
    const issue =
      known[index] ??
      api<Issue>(root + '/issues', {
        title: task.title.replace(task.id, '[' + task.id + ']'),
        body: issueBody(task, base),
        labels: task.labels,
        milestone: milestone.number,
      })
    if (task.dependencies.length && issue.state === 'open') {
      const path = root + '/issues/' + issue.number + '/dependencies/blocked_by'
      const blockers = pages<{ id: number }>(path)
      for (const dependency of task.dependencies) {
        const parent = entries.find((e) => e.task.id === dependency)?.issue
        if (!parent) throw new Error('前置缺失 ' + dependency)
        if (!blockers.some((row) => row.id === parent.id)) api(path, { issue_id: parent.id })
      }
    }
    entries.push({ task, issue })
  }
  return entries
}
