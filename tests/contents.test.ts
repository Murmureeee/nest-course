import { readdirSync, readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { checkAssessment, checkDraft } from '../scripts/audit.ts'
import { lessons, phases, route, stages, bookmarks, validateRoute } from '../scripts/chapters.ts'
import { templates } from '../scripts/study/local.ts'

const text = (name: string) => readFileSync(name, 'utf8').replaceAll('\r', '')

it('每个大纲保留上站成果、动手对照与判据，汇总页按同序标出开放程度', () => {
  const index = text('docs/roadmap/index.md')
  expect(
    index
      .split('\n')
      .filter((l) => l.startsWith('| ['))
      .map((l) => l.split(']')[0]?.slice(3)),
  ).toEqual([...stages.map((s) => s.id + ' ' + s.title), '毕业项目'])
  for (const stage of stages) {
    const path = 'docs/roadmap/' + stage.id + '.md'
    const page = text(path)
    expect(page, path).toContain('直接前置')
    expect(page, path).toMatch(/## 对照实验\s+\S[\s\S]+## 通过条件\s+\S/)
    const state = stage.partial ? '部分开放' : stage.lessons.length ? '已开放' : '规划'
    expect(index).toContain(
      '](./' + stage.id + '.md) | ' + state + ' | ' + stage.goal.replace(/。$/, ''),
    )
    if (state !== '已开放') expect(page).toMatch(/规划|大纲/)
  }
})

it('所有正文的标题、实际文件、静态命令与目录一一对应，旧书签独立于搜索', () => {
  const contents = readdirSync('docs/courses', { recursive: true, encoding: 'utf8' })
    .filter((n) => n.endsWith('.md'))
    .map((n) => n.replaceAll('\\', '/'))
  expect(contents.sort()).toEqual(lessons.map((l) => l.path + '.md').sort())
  for (const [old, target] of Object.entries(bookmarks)) {
    expect(lessons.find((l) => l.storage === old)?.path).toBe(target)
  }
  for (const row of lessons) {
    const src = text('docs' + row.link + '.md')
    const [title, space, question, gap, opening] = src.split('\n')
    expect(title, row.id).toBe('# ' + row.id + ' ' + row.heading)
    expect([space, gap], row.id).toEqual(['', ''])
    expect(opening, row.id).not.toBe('---')
    expect(row.subtitle).toBeTruthy()
    expect(question, row.id).toBe('**' + row.subtitle + '**')
    expect(src.match(/^# /gm)).toHaveLength(1)
    expect(src, row.id).not.toMatch(/\*\*本课目标\*\*|回到 03\.09/)
    for (const [, name] of src.matchAll(/node (examples\/[\w/-]+\.ts)/g))
      expect(text(name!)).toBeTruthy()
  }
})

it('任务随阅读位置出现，不能依赖未来任务，量表覆盖本阶段的独立命令', () => {
  const tasks = templates(),
    done = new Set<string>()
  expect(
    readdirSync('tickets')
      .filter((f) => f.startsWith('COURSE-'))
      .sort(),
  ).toEqual(tasks.map((t) => t.id + '.md').sort())
  const listed = text('tickets/README.md')
    .split('\n')
    .filter((l) => l.includes('](./COURSE-'))
  expect(listed).toEqual(
    tasks.map(
      (task) =>
        '| ' +
        task.at +
        ' | [' +
        task.title +
        '](./' +
        task.id +
        '.md) | ' +
        (task.dependencies.map((id) => id.slice(7)).join('、') || '无') +
        ' |',
    ),
  )
  for (const task of tasks) {
    for (const id of task.dependencies) expect(done.has(id), task.id + ' → ' + id).toBe(true)
    done.add(task.id)
  }
  for (const phase of phases) {
    const rubric = text('docs/assessments/phase-' + phase.id + '.md')
    expect(rubric.split('\n')[2]).toMatch(/^[*]{2}.+[*]{2}$/)
    expect(rubric.split('\n')[4]).not.toBe('---')
    const exams = tasks.filter((t) => t.phase === phase.id && t.labels.includes('type:assessment'))
    expect(exams.length).toBeGreaterThan(0)
    for (const exam of exams) {
      checkAssessment(exam.at, rubric)
      const commands = exam.body.match(/pnpm assess[:a-z]*/g) ?? []
      expect(commands.length, exam.id).toBeGreaterThan(0)
      for (const command of commands) expect(rubric).toContain(command)
    }
    expect(rubric).toContain('pnpm practice')
    expect(rubric).toContain('补练')
    expect(rubric.match(/::: details/g)?.length).toBeGreaterThanOrEqual(5)
  }
  expect(route.find((r) => r.title.includes('Testcontainers'))?.requires).toContain(
    route.find((r) => r.title.includes('容器运行环境'))?.id,
  )
  expect(route.find((r) => r.title.includes('Cookie'))?.requires).toContain(
    route.find((r) => r.title === '请求与界面状态')?.id,
  )
})

it.each(['倒序', '跳课', '未来前置', '规划夹在正文之间'] as const)('阻止%s', (mode) => {
  const copy = structuredClone(stages)
  const rows = copy[0]!.rows
  if (mode === '倒序') rows.reverse()
  if (mode === '跳课') rows.splice(1, 1)
  if (mode === '未来前置') rows[1]!.requires = [rows[2]!.id]
  if (mode === '规划夹在正文之间') rows[1]!.path = undefined
  expect(() => validateRoute(copy)).toThrow(/倒序或跳课|未学前置|未开放/)
})

it('每个具名断言都有唯一任务，布置时读者已经见过对应的示范', () => {
  const cases: string[] = []
  for (const file of readdirSync('exercises', { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts') || !file.replaceAll('\\', '/').includes('/tests/')) continue
    const source = text('exercises/' + file)
    for (const [, key] of source.matchAll(/\bit\(['"]([PA]\d+[a-z]?) /g)) cases.push(key!)
  }
  const tasks = templates()
  const bound = tasks.flatMap((task) => task.selectors)
  expect(bound.sort()).toEqual(cases.sort())
  expect(new Set(bound).size).toBe(bound.length)
  const first = new Map<string, string>()
  for (const row of lessons) {
    for (const [, key] of text('docs' + row.link + '.md').matchAll(
      /pnpm practice:[a-z]+ -t (P\d+)/g,
    )) {
      if (!first.has(key!)) first.set(key!, row.id)
    }
  }
  for (const task of tasks) {
    for (const name of task.selectors) {
      if (!name.startsWith('P')) continue
      const id = first.get(name.replace(/[a-z]$/, ''))
      expect(id, task.id + ' ' + name).toBeDefined()
      expect(id! <= task.at, task.id + ' ' + name + ' 超前').toBe(true)
    }
  }
})

it('目录显示知识点，问题留在正文。每个阶段的短标题可单独辨认', () => {
  for (const phase of phases) {
    const labels = phase.lessons.map((row) => row.shortTitle)
    expect(new Set(labels).size).toBe(labels.length)
    for (const label of labels) expect(label).toMatch(/^[^·？?]+$/)
  }
})

it('主标题只放课号与知识点，副标题单独强调，不产生章节或水平分隔线', () => {
  const first = text('docs/courses/01/01.md')
  const question = '用户不存在，还是服务停了？'
  const formatted = '**' + question + '**'
  expect(first.startsWith('# 01.01 HTTP 响应\n\n' + formatted + '\n\n')).toBe(true)
  for (const bare of [question, '### ' + question, formatted + '\n\n---']) {
    expect(checkDraft('01.01', first.replace(formatted, bare)).join(' ')).toMatch(/副标题|分隔线/)
  }
  expect(checkDraft('01.01', first)).toEqual([])
  const combined = first.replace(/^#[^\n]+\n\n[^\n]+/, '# 01.01 HTTP 响应 · 用户不存在还是服务停了')
  expect(checkDraft('01.01', combined).join(' ')).toMatch(/主标题|副标题/)
  expect(
    checkDraft('01.01', first.replace('用户不存在，还是服务停了？', '随便猜猜')).join(' '),
  ).toMatch(/副标题/)
})

it('开始学习说明读者、基础、学习路径、作品与学法，安装和自检留在环境准备', () => {
  const home = text('docs/index.md')
  const setup = text('docs/guide/index.md')
  expect(home).toMatch(/^# 开始学习$/m)
  expect(home).not.toMatch(/pnpm|node -v|VS Code|package\.json|已安装依赖|下载课程|\.zip|\x60{3}/i)
  expect(home).toMatch(/适合谁|适合什么人/)
  expect(home).toContain('基础')
  for (const topic of ['HTTP', 'Node.js', 'TypeScript', 'NestJS']) expect(home).toContain(topic)
  expect(home).toMatch(/已开放[\s\S]*工单收件箱[\s\S]*用户模块/)
  expect(home).toContain('规划')
  expect(home).toContain('脚手架')
  expect(home).toContain('](./roadmap/graduation.md)')
  expect(home).toMatch(/预测|先猜/)
  expect(home).toMatch(/独立|合上/)
  expect(setup).toMatch(/^# 环境准备$/m)
  for (const detail of [
    'Node.js',
    'pnpm',
    'VS Code',
    'package.json',
    'pnpm student:doctor',
    '已安装依赖',
  ]) {
    expect(setup).toContain(detail)
  }
  expect(setup).toContain('pnpm install --frozen-lockfile')
  expect(setup).toContain('node learning/hello.mjs')
  expect(setup).not.toMatch(/pnpm (?:practice|learn|assess)/)
})

it('两种学习方式都有入口。已有个人仓库能直接继续，并区分课程更新与进度同步', () => {
  const home = text('docs/index.md')
  const setup = text('docs/guide/index.md')
  const study = text('docs/guide/study.md')
  expect(home).toContain('个人学习仓库')
  expect(setup).toContain('下载课程压缩包')
  expect(setup).toContain('无需 GitHub 账号')
  expect(setup).toContain('已有个人学习仓库')
  expect(setup).toContain('](./study.md#获取官方新课)')
  const repo = setup.split('{#repository}')[1]?.split('\n## ')[0] ?? ''
  expect(repo).toMatch(
    /git clone[\s\S]*gh auth login[\s\S]*gh auth status[\s\S]*pnpm student:init --cloud[\s\S]*nest-course-study/,
  )
  expect(repo).not.toContain('main.zip')
  expect(study).toContain('](./index.md#repository)')
  expect(study).toContain('pnpm student:update')
  expect(study).toContain('pnpm student:sync')
})

it('补读目录按问题定位', () => {
  for (const f of readdirSync('docs/guide').filter((f) => f.endsWith('.md'))) {
    expect(text('docs/guide/' + f), f).not.toMatch(/^#{1,3} (?:COURSE-[0-9]+|[0-9]{2}[.][0-9]{2})/m)
  }
})
