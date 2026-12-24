import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import ts from 'typescript'
import { expect, it } from 'vitest'

import { lessons } from '../scripts/chapters.ts'

// 每次从正文提取可运行程序，只改教材让读者改的那一个条件。
const samples = [
  ['start', '3', '= 2', "= '2'", 2322],
  ['values', '日报 3 true', 'limit = 3', "limit = '3'", 2322],
  ['functions', 'true false', 'allowed(2)', "allowed('2')", 2345],
  ['objects', '2 0 4', 'limit ?? 2', 'limit', 2322],
  ['arrays', '2 2 0 4', '[0]?.limit', '[0].limit', 2532],
  ['unions', '4 3', "resolveLimit('auto')", "resolveLimit('AUTO')", 2345],
] as const

it('六次日报实验能运行，改一处能在该行看到相应诊断', () => {
  mkdirSync('.artifacts', { recursive: true })
  const dir = mkdtempSync(resolve('.artifacts/ts-lesson-'))
  try {
    const files: string[] = []
    const expected: [string, number, number][] = []
    for (const [path, output, before, after, code] of samples) {
      const row = lessons.find((r) => r.path === '03/' + path)!
      const page = readFileSync('docs' + row.link + '.md', 'utf8').replaceAll('\r', '')
      const folder = 'learning/ts-' + row.id
      expect(page).toContain('pnpm sandbox ' + row.command)
      expect(page).toContain('pnpm exec tsc -p ' + folder)
      expect(page).toContain('node ' + folder + '/report.ts')
      const fence = '```'
      const source =
        page.split(fence + 'ts [' + folder + '/report.ts]\n')[1]?.split('\n' + fence)[0] ?? ''
      expect(source, path).toContain(before)
      const normal = join(dir, path + '.ts'),
        changed = join(dir, path + '-changed.ts')
      writeFileSync(normal, source)
      writeFileSync(changed, source.replace(before, after))
      files.push(normal, changed)
      expected.push([changed, source.split(before)[0]!.split('\n').length, code])
      const run = spawnSync(process.execPath, [normal], {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 5000,
      })
      expect(run.status, run.stderr).toBe(0)
      expect(run.stdout.trim()).toBe(output)
      if (path === 'start')
        expect(
          spawnSync(process.execPath, [changed], {
            encoding: 'utf8',
            windowsHide: true,
          }).stdout.trim(),
        ).toBe('21')
    }
    const { options } = ts.parseJsonConfigFileContent(
      { extends: '../../tsconfig.base.json' },
      ts.sys,
      dir,
    )
    const program = ts.createProgram(files, options)
    const actual = ts
      .getPreEmitDiagnostics(program)
      .map(({ file, start, code }) => [
        file && resolve(file.fileName),
        file && file.getLineAndCharacterOfPosition(start ?? 0).line + 1,
        code,
      ])
    expect(actual).toHaveLength(expected.length)
    expect(actual).toEqual(expect.arrayContaining(expected))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}, 15000)
