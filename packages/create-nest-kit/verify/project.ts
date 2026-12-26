import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { verifyHttp } from './http.ts'

const pnpm = process.env['npm_execpath']
if (!pnpm || !pnpm.includes('pnpm')) throw new Error('请用 pnpm run verify 运行')
const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url))
const root = await mkdtemp(join(tmpdir(), 'nest-kit check '))
console.log('本轮验收目录', root)
const groups = [['minimal']]
if (!process.argv.includes('--minimal-only')) groups.push(['standard'])
if (process.argv.includes('--all'))
  groups.push(['standard', '--openapi', '--redis', '--bullmq', '--docker'])

for (const flags of groups) {
  const name = flags.length > 1 ? 'complete' : 'demo-' + flags[0]
  const cwd = join(root, name)
  execFileSync(process.execPath, [cli, name, '--preset', ...flags], { cwd: root, stdio: 'inherit' })
  const contents = await readFile(join(cwd, '.env.example'), 'utf8')
  await writeFile(
    join(cwd, '.env'),
    contents
      .replace('user:replace_me@127.0.0.1:5432', 'notes:local_notes_only@127.0.0.1:55406')
      .replace('REDIS_PORT=6379', 'REDIS_PORT=56306'),
    { flag: 'wx' },
  )

  // 子进程只读取新工程的练习配置，防止误用当前终端的数据库。
  const env = { ...process.env }
  for (const key of ['DATABASE_URL', 'REDIS_HOST', 'REDIS_PORT', 'NODE_PATH']) delete env[key]
  const run = (command: string) =>
    execFileSync(process.execPath, [pnpm, ...command.split(' ')], {
      cwd,
      env,
      stdio: 'inherit',
      windowsHide: true,
    })
  run('install --no-frozen-lockfile')
  if (flags.includes('standard')) run('db:migrate')
  run('typecheck')
  run('test')
  run('run build')
  run('lint')
  await verifyHttp(cwd, flags)
}
