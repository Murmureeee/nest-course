import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'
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
