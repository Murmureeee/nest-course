import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { directory, readJournal, save, summary } from './records.ts'
import { createIssues } from './study/issues.ts'
import { backup, restore, templates } from './study/local.ts'
import { setupProject } from './study/project.ts'
import { syncProgress } from './study/sync.ts'
import { initialize, personal, update } from './study/workspace.ts'

function main() {
  const [action = '', ...args] = process.argv.slice(2).filter((arg) => arg !== '--')
  const root = resolve(directory, '..')
  if (
    action === 'tasks' &&
    args.length === 1 &&
    (args[0] === '--github' || args[0] === '--project')
  ) {
    const repo = personal(root)
    const entries = createIssues(repo.full_name)
    const links = entries.map((row) => row.task.id + ' ' + row.issue.html_url)
    if (args[0] === '--project') links.push(setupProject(repo.owner.login, repo.full_name, entries))
    return links.join('\n')
  }
  if (action === 'init' && args.length === 1 && args[0] === '--cloud') return initialize(root)
  if (action === 'update' && !args.length) return update(root)
  if (action === 'sync' && args.length <= 1) {
    const choice = args[0]?.replace(/^--resolve=/, '')
    if (choice !== undefined && choice !== 'local' && choice !== 'remote')
      throw new Error('可选 --resolve=local 或 --resolve=remote')
    personal(root)
    return syncProgress(directory, choice)
  }
  if (action === 'restore' && args.length === 1 && args[0]) return restore(args[0])
  if (args.length) throw new Error('请核对选项，参见 docs/guide/study.md')
  switch (action) {
    case 'doctor': {
      readJournal()
      templates()
      const [major, minor] = process.versions.node.split('.').map(Number)
      if (Number(major) < 24 || (major === 24 && Number(minor) < 12))
        throw new Error('需要 Node.js 24.12+')
      return (
        'Node ' +
        process.version +
        ' · 本机档案与任务模板可读 · ' +
        (existsSync(join(directory, '../node_modules/vitest'))
          ? '已安装依赖'
          : '请先 pnpm install --frozen-lockfile')
      )
    }
    case 'init':
      if (!existsSync(join(directory, 'progress.json'))) save({})
      return '本地学习目录 ' + directory
    case 'status': {
      const result = summary(readJournal())
      return (
        '已读或已练 ' +
        result.read +
        '/' +
        result.states.length +
        ' · 已验收 ' +
        result.passed +
        ' · 建议继续 ' +
        (result.next ?? '阶段复盘')
      )
    }
    case 'backup':
      return backup()
    case 'tasks':
      return templates()
        .map(
          (task) =>
            'M' +
            task.phase +
            ' · ' +
            task.at +
            ' · ' +
            task.title +
            ' · ' +
            (task.dependencies.join(' + ') || '无待完成前置') +
            ' · tickets/' +
            task.id +
            '.md',
        )
        .join('\n')
    default:
      throw new Error('请参见 docs/guide/study.md')
  }
}
try {
  console.log(main())
} catch (error) {
  console.error(error instanceof Error ? error.message : '操作失败')
  process.exitCode = 1
}
