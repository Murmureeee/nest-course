import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { catalog } from '../docs/.vitepress/catalog.ts'
import { ids } from '../scripts/chapters.ts'
const text = (path: string) => readFileSync(path, 'utf8')
const no = (n: number) => String(n).padStart(2, '0')

it('每个阶段包含章节与前置、实验及验收', () => {
  for (let n = 1; n <= 16; n++) {
    const stage = text('docs/roadmap/' + no(n) + '.md')
    for (const heading of ['前置能力', '## 章节与练习', '## 对照实验', '## 通过条件'])
      expect(stage).toContain(heading)
    expect(
      stage
        .split('\n')
        .filter(
          (line) => line.startsWith('| ' + no(n) + '.') || line.startsWith('| [' + no(n) + '.'),
        ).length,
    ).toBeGreaterThanOrEqual(8)
  }
})
it('每课同时提供教学与独立验收，导航和进度顺序一致', () => {
  const roadmap = text('docs/roadmap/01.md')
  for (let n = 1; n <= 12; n++) {
    const lesson = text('docs/courses/01/' + no(n) + '.md')
    const title = lesson.split('\n')[0]?.slice(2) ?? ''
    expect(title).toMatch(/^01\.\d\d /)
    expect(roadmap).toContain('[' + title + ']')
    for (const item of [
      '本课目标',
      '独立练习',
      '::: details',
      '自测与验收',
      '继续查阅',
      'pnpm learn 01.' + no(n),
    ])
      expect(lesson).toContain(item)
  }
})

it('第二阶段 11 课的目录、进度、可运行实验和两级以上提示一致', () => {
  const roadmap = text('docs/roadmap/02.md')
  const lessons = catalog('courses/02')
  expect(lessons).toHaveLength(11)
  expect([...catalog('courses/01'), ...lessons].map((row) => row.text.slice(0, 5))).toEqual(ids)
  for (const row of lessons) {
    const id = row.text.slice(0, 5)
    expect(roadmap).toContain('[' + row.text + '](..' + row.link + '.md)')
    const body = text('docs' + row.link + '.md')
    for (const part of [
      '前置',
      '分钟',
      '本课目标',
      '预测',
      '实验',
      '排错',
      '独立练习',
      '自测与验收',
      '继续查阅',
      'pnpm learn ' + id + ' read',
    ])
      expect(body, id).toContain(part)
    expect(body.match(/::: details/g)?.length, id).toBeGreaterThanOrEqual(2)
    expect(body, id).toMatch(/node examples\/node\/[a-z]+\.ts/)
    for (const [, name] of body.matchAll(/node (examples\/node\/[a-z]+\.ts)/g))
      expect(text(name!)).toBeTruthy()
  }
  expect(roadmap).toContain('../assessments/phase-02.md')
  const rubric = text('docs/assessments/phase-02.md')
  for (const cmd of ['pnpm practice:node', 'pnpm assess:node', 'pnpm lab:node'])
    expect(rubric).toContain(cmd)
  expect(rubric.match(/::: details/g)).toHaveLength(5)
})
