import { it, expect } from 'vitest'

import { ids, lessons, stages, validateRoute, route } from '../scripts/chapters.ts'

it('用过用户模块再拆容器，首次推荐不折返', () => {
  const byTopic = (topic: string) => lessons.findIndex((row) => row.title.includes(topic))
  for (const [before, after] of [
    ['工厂与依赖注入', 'Reflect 元数据'],
    ['控制器与路由', 'Mini IoC'],
  ] as const) {
    expect(byTopic(before)).toBeGreaterThanOrEqual(0)
    expect(byTopic(before)).toBeLessThan(byTopic(after))
  }
  expect(ids).toEqual([...new Set(ids)].sort())
})

import { readFileSync } from 'node:fs'

import { checkAssessment, checkDraft, brokenLinks } from '../scripts/audit.ts'

it('不能在第三阶段提前考容器，未开放正文不能链接', () => {
  const end = lessons.find((r) => r.path === '03/metadata')!.id
  const rubric = readFileSync('docs/assessments/phase-03.md', 'utf8')
  expect(() => checkAssessment(end, rubric + '\npnpm assess:ioc -t A31')).toThrow(/考核超前/)
  expect(() => checkAssessment(end, rubric + '\n[必做](../courses/04/04.md)')).toThrow(/考核超前/)
  for (const early of [
    'pnpm practice:ioc -t P39a',
    'P39e',
    'A31',
    'pnpm practice:ts',
    'pnpm assess:ts',
    'pnpm practice:nest -t P403',
    'pnpm assess:types -t A32',
  ]) {
    expect(() => checkAssessment(end, early), early).toThrow(/考核超前/)
  }
  expect(() => checkAssessment(end, rubric)).not.toThrow()
  expect(
    brokenLinks(new Map([['/a.html', '<a href="/courses/05/02.html">x</a>']]), '/'),
  ).toHaveLength(1)
  expect(brokenLinks(new Map([['/a.html', '<a href="#ghost">x</a>']]), '/')).toHaveLength(1)
  expect(
    brokenLinks(new Map([['/a.html', '<a href="#here">x</a><h2 id="here">x</h2>']]), '/'),
  ).toEqual([])
})

it('试稿须给出可重放的决定、可改变的输入与迁移任务', () => {
  const plan = route.find((row) => !row.path) ?? route.at(-1)!
  expect(
    checkDraft(
      plan.id,
      '# 05.02 源码导航\n\n本课目标是深入理解源码。\n运行 pnpm lab:nest。完成作业。',
    ).length,
  ).toBeGreaterThan(1)
})

it('旧记录的内容键不能跟着显示编号互换', () => {
  const copy = structuredClone(stages)
  const changed = copy.flatMap((s) => s.rows).filter((r) => r.path && r.storage !== r.id)
  const a = changed[0]!,
    b = changed[1]!
  const temp = a.storage
  a.storage = b.storage
  b.storage = temp
  expect(() => validateRoute(copy)).toThrow(/身份/)
})

it('投递的验收任务不能先于投递示范', () => {
  expect(() =>
    checkAssessment(lessons.find((r) => r.path === '03/05')!.id, 'pnpm practice:types -t P38'),
  ).toThrow(/考核超前/)
})
