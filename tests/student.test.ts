import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, expect, it } from 'vitest'

import { ids } from '../scripts/chapters.ts'
import { record, save } from '../scripts/records.ts'
import { findIssue, issueBody } from '../scripts/study/issues.ts'
import { templates } from '../scripts/study/local.ts'
import { initialFields } from '../scripts/study/project.ts'
import { syncProgress } from '../scripts/study/sync.ts'
import { mergeCourse, verifyWorkspace } from '../scripts/study/workspace.ts'

const temp: string[] = []
function device() {
  const cwd = mkdtempSync(join(tmpdir(), 'nest learner '))
  temp.push(cwd)
  for (const path of ['scripts', 'tickets', 'package.json'])
    cpSync(path, join(cwd, path), { recursive: true })
  const run = (script: string, ...args: string[]) =>
    spawnSync(process.execPath, ['scripts/' + script + '.ts', ...args], {
      cwd,
      encoding: 'utf8',
      env: { PATH: '', SystemRoot: process.env['SystemRoot'] },
    })
  const student = (...args: string[]) => {
    const result = run('student', ...args)
    expect(result.status, result.stderr).toBe(0)
    return result.stdout.trim()
  }
  const learn = (...args: string[]) => expect(run('learn', ...args).status).toBe(0)
  const dir = join(cwd, 'learning')
  const journal = () => readFileSync(join(dir, 'progress.json'), 'utf8')
  return { cwd, dir, run, student, learn, journal }
}
afterEach(() => {
  for (const path of temp.splice(0)) rmSync(path, { recursive: true, force: true })
})

it('两位同学无 Git 或 AI 也能初始化、自检、看任务和恢复本地进度', () => {
  const a = device(),
    b = device()
  expect(a.student('tasks')).toContain('COURSE-014')
  expect(a.student('doctor')).toContain('Node')
  expect(a.student('tasks')).toContain('COURSE-009')
  expect(existsSync(a.dir)).toBe(false)
  a.student('init')
  b.student('init')
  a.learn('01.01', 'pass', '3', '私人证据')
  const old = a.journal()
  const backup = a.student('backup')
  a.learn('01.02', 'read')
  a.student('init')
  expect(a.student('status')).toContain('01.03')
  expect(a.student('status')).not.toContain('私人证据')
  expect(b.student('status')).toContain('01.01')
  const second = a.journal()
  const saved = a.student('restore', backup)
  expect(a.journal()).toBe(old)
  expect(readFileSync(saved, 'utf8')).toBe(second)
  writeFileSync(backup, '{"99.99":null}')
  expect(a.run('student', 'restore', backup).status).not.toBe(0)
  expect(a.journal()).toBe(old)
  expect(b.journal()).not.toContain('私人证据')
})

const gitAvailable = spawnSync('git', ['--version']).status === 0
it('按固定编号重用已关闭的任务，模板只依赖当期三条阻塞关系，考核可以自评', () => {
  const list = templates().filter((t) => t.phase === '01')
  expect(list.map((t) => t.dependencies)).toEqual([
    [],
    [],
    ['COURSE-006', 'COURSE-007'],
    ['COURSE-008'],
  ])
  expect(new Set(list.flatMap((t) => t.labels)).size).toBe(6)
  const issue = { title: '[COURSE-009] 自定义说明', state: 'closed', body: '' }
  expect(findIssue([issue], 'COURSE-009')).toBe(issue)
  expect(() => findIssue([issue, issue], 'COURSE-009')).toThrow()
  const body = issueBody(list[3]!, 'https://example.com/study/blob/main')
  expect(body).toContain('pnpm assess')
  expect(body).toContain('自评')
  expect(initialFields(list[3]!, ['COURSE-008'])).toMatchObject({
    Status: '等待前置',
    'Estimated Hours': 1.5,
  })
  expect(initialFields(list[2]!, [])).toMatchObject({ Status: '可开始' })
  expect(body).not.toMatch(/\]\(\.\.?\//)
})
it.runIf(gitAvailable)(
  '两台电脑同步仅传章节白名单，保留本机证据，第三台独立，重考冲突可恢复',
  () => {
    const a = device(),
      second = device(),
      b = device()
    const git = (cwd: string, ...args: string[]) =>
      execFileSync('git', args, { cwd, encoding: 'utf8' })
    for (const d of [a, second, b]) git(d.cwd, 'init', '-q')
    const remote = join(b.cwd, 'example.git')
    git(b.cwd, 'init', '--bare', remote)
    for (const d of [a, second]) git(d.cwd, 'remote', 'add', 'origin', remote)
    a.learn('01.01', 'pass', '3', 'private-token')
    b.learn('01.03', 'read')
    const other = b.journal()
    syncProgress(a.dir)
    expect(git(remote, 'ls-tree', '-r', '--name-only', 'student-progress').trim()).toBe(
      'progress.json',
    )
    expect(git(remote, 'show', 'student-progress:progress.json')).not.toMatch(
      /private-token|evidence/,
    )
    second.learn('01.02', 'read')
    second.learn('02.11', 'practice', '0', 'private-node')
    second.learn('04.10', 'practice', '0', 'private-http')
    second.learn('03.09', 'pass', '3', 'private-container')
    syncProgress(second.dir)
    expect(second.journal()).toContain('01.01')
    expect(second.journal()).not.toContain('private-token')
    syncProgress(a.dir)
    expect(a.journal()).toContain('01.02')
    expect(a.journal()).toContain('02.11')
    expect(a.journal()).not.toContain('private-node')
    expect(a.journal()).toContain('04.10')
    expect(a.journal()).toContain('03.09')
    expect(a.journal()).not.toMatch(/private-http|private-container/)
    expect(a.journal()).toContain('private-token')
    a.learn('01.01', 'pass', '4', '设备一')
    second.learn('01.01', 'pass', '5', '设备二')
    syncProgress(a.dir)
    const before = second.journal()
    expect(() => syncProgress(second.dir)).toThrow(/01.01/)
    expect(second.journal()).toBe(before)
    expect(git(remote, 'show', 'student-progress:progress.json')).toContain('"level": 4')
    syncProgress(second.dir, 'remote')
    expect(second.journal()).toContain('"level": 4')
    expect(second.journal()).toContain('设备二')
    expect(b.journal()).toBe(other)
  },
  30000,
)

it.runIf(gitAvailable)(
  '拒绝公共或他人的推送地址，更新遇到未保存或已修改的练习会停止',
  () => {
    const { cwd } = device()
    const git = (...args: string[]) =>
      execFileSync(
        'git',
        [
          '-c',
          'core.autocrlf=false',
          '-c',
          'user.name=test',
          '-c',
          'user.email=test@localhost',
          ...args,
        ],
        { cwd, encoding: 'utf8' },
      )
    git('init', '-q', '-b', 'main')
    git('remote', 'add', 'origin', 'https://github.com/learner/nest-course-study.git')
    verifyWorkspace(cwd, 'learner/nest-course-study')
    expect(() => verifyWorkspace(cwd, 'another/nest-course-study')).toThrow()
    git('remote', 'set-url', '--push', 'origin', 'https://github.com/Murmureeee/nest-course.git')
    expect(() => verifyWorkspace(cwd, 'learner/nest-course-study')).toThrow()
    git('add', '.')
    git('commit', '-qm', 'start')
    git('switch', '-qc', 'source')
    writeFileSync(join(cwd, 'lesson.md'), 'lesson')
    git('add', '.')
    git('commit', '-qm', 'lesson')
    git('switch', '-q', 'main')
    writeFileSync(join(cwd, 'work.ts'), 'my work')
    expect(() => mergeCourse(cwd, 'source')).toThrow(/工作区/)
    git('add', '.')
    git('commit', '-qm', 'personal')
    git('config', 'user.name', 'test')
    git('config', 'user.email', 'test@localhost')
    mergeCourse(cwd, 'source')
    expect(readFileSync(join(cwd, 'lesson.md'), 'utf8')).toBe('lesson')
    expect(readFileSync(join(cwd, 'work.ts'), 'utf8')).toBe('my work')
    const file = 'exercises/phase-01/starter/tickets.ts'
    for (const branch of ['source', 'main']) {
      git('switch', '-q', branch)
      cpSync('exercises/phase-01/starter', join(cwd, 'exercises/phase-01/starter'), {
        recursive: true,
      })
      writeFileSync(join(cwd, file), branch)
      git('add', file)
      git('commit', '-qm', branch)
    }
    expect(() => mergeCourse(cwd, 'source')).toThrow(/练习/)
    expect(readFileSync(join(cwd, file), 'utf8')).toBe('main')
  },
  30000,
)

it('M02 模板关联自己的里程碑、前置与评分依据，保留 M01', () => {
  const tasks = templates()
  expect(tasks.map((t) => t.id)).toEqual([
    'COURSE-006',
    'COURSE-007',
    'COURSE-008',
    'COURSE-009',
    'COURSE-011',
    'COURSE-012',
    'COURSE-013',
    'COURSE-014',
    'COURSE-015',
    'COURSE-016',
    'COURSE-017',
    'COURSE-018',
    'COURSE-019',
    'COURSE-020',
    'COURSE-021',
    'COURSE-022',
  ])
  const latest = tasks.slice(8)
  expect(latest.map((t) => t.phase)).toEqual(['03', '03', '04', '04', '04', '04', '03', '03'])
  for (const [i, task] of latest.entries()) {
    expect(task.dependencies).toEqual(i ? [latest[i - 1]!.id] : [])
    expect(issueBody(task, 'https://example.org/repo/blob/main')).toContain(
      'phase-' + task.phase + '.md',
    )
  }
  const node = tasks.filter((t) => t.phase === '02')
  expect(node.map((t) => t.dependencies)).toEqual([
    [],
    [],
    ['COURSE-012'],
    ['COURSE-011', 'COURSE-013'],
  ])
  for (const task of node) {
    const body = issueBody(task, 'https://example.org/repo/blob/main')
    expect(body).toContain('/docs/roadmap/02.md')
    expect(body).toContain('phase-02.md')
    expect(body).not.toMatch(/phase-01|\]\(\.\.?\//)
  }
  expect(initialFields(node[3]!, ['COURSE-011'])).toMatchObject({
    Status: '等待前置',
    'Estimated Hours': 2,
  })
  expect(initialFields(node[2]!, []).Status).toBe('可开始')
})

it('CLI 保留旧档和私人证据，恢复后继续跨阶段，05 仍拒绝', () => {
  const a = device()
  let log = record({}, '01.01', 'pass', 3, 'history-proof')
  for (const [last, first] of [
    ['02.11', '03.01'],
    ['03.08', '04.01'],
    ['04.10', '03.09'],
  ] as const) {
    for (const id of ids.slice(0, ids.indexOf(last)))
      if (!Object.hasOwn(log, id)) log = record(log, id, 'read')
    save(log, a.dir)
    a.learn(last, 'read')
    expect(a.run('learn').stdout).toContain('建议继续 ' + first)
    const file = a.student('backup')
    a.learn(first, 'practice')
    a.student('restore', file)
    expect(a.student('status')).toContain(first)
    expect(a.journal()).toContain('history-proof')
  }
  a.learn('03.09', 'read')
  expect(a.student('status')).toContain('01.02')
  expect(a.run('learn', '05.01', 'read').status).not.toBe(0)
}, 30000)
