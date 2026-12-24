import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { fromCommand } from './chapters.ts'

const [, , input, suffix = ''] = process.argv
const row = fromCommand(input ?? '')
const id = input!.startsWith('v3:03.') ? 'ts-' + row.id : input!.replace(/^v[123]:/, '')
const blank = [
  '03/start',
  '03/values',
  '03/functions',
  '03/objects',
  '03/arrays',
  '03/unions',
].includes(row.path!)
if (!['03', '04', '05'].includes(row.id.slice(0, 2)) || !/^[a-z0-9-]*$/.test(suffix))
  throw new Error('示例 pnpm sandbox v3:03.01 或 pnpm sandbox 04.06 retry')
const dir = join('learning', id + (suffix ? '-' + suffix : ''))
const folder = row.id.startsWith('04')
  ? 'nest'
  : ['03.06', '03.07'].includes(row.storage)
    ? 'meta'
    : 'types'
const from = join('examples', folder)
if (existsSync(dir))
  throw new Error('已保留原目录。另选新名字，例如 pnpm sandbox ' + row.command + ' retry2')
mkdirSync(dir, { recursive: true })
if (blank) writeFileSync(join(dir, 'report.ts'), '')
else {
  for (const name of readdirSync(from))
    if (name.endsWith('.ts')) copyFileSync(join(from, name), join(dir, name))
}
writeFileSync(
  join(dir, 'tsconfig.json'),
  JSON.stringify(
    {
      extends:
        folder === 'types' ? '../../tsconfig.base.json' : '../../examples/tsconfig.emit.json',
      compilerOptions: { rootDir: '.', outDir: 'dist' },
      include: ['*.ts'],
    },
    null,
    2,
  ) + '\n',
)
console.log(dir, '已准备好。只改副本，改后重新检查或编译。')
