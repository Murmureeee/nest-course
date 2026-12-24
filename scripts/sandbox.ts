import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , id, suffix = ''] = process.argv
if (!id || !/^(03\.0[1-9]|04\.(0[1-9]|10))$/.test(id) || !/^[a-z0-9-]*$/.test(suffix))
  throw new Error('示例 pnpm sandbox 03.01 或 pnpm sandbox 04.06 retry')
const dir = join('learning', id + (suffix ? '-' + suffix : ''))
const folder = id.startsWith('04') ? 'nest' : ['03.06', '03.07'].includes(id) ? 'meta' : 'types'
const from = join('examples', folder)
if (existsSync(dir))
  throw new Error('已保留原目录。另选新名字，例如 pnpm sandbox ' + id + ' retry2')
mkdirSync(dir, { recursive: true })
for (const name of readdirSync(from))
  if (name.endsWith('.ts')) copyFileSync(join(from, name), join(dir, name))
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
