import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

// 仅适用于本实验创建、其他人无法改写的目录树。
async function readInside(root: string, name: string) {
  const file = await realpath(resolve(root, name))
  const path = relative(await realpath(root), file)
  if (!path || path === '..' || path.startsWith('..' + sep) || isAbsolute(path)) return 'denied'
  return readFile(file, 'utf8')
}
const dir = await mkdtemp(join(tmpdir(), 'course-paths-'))
const root = join(dir, 'data')
const report: Record<string, string> = {}
try {
  await mkdir(root)
  await mkdir(join(dir, 'data-old'))
  await writeFile(join(root, 'user.txt'), 'Lin')
  await writeFile(join(dir, 'private.txt'), 'outside')
  await writeFile(join(dir, 'data-old', 'old.txt'), 'sibling')
  report['allowed'] = await readInside(root, 'user.txt')
  report['outside'] = await readInside(root, '../private.txt')
  report['sibling'] = await readInside(root, '../data-old/old.txt')
  try {
    await readInside(root, 'missing.txt')
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error
    report['missing'] = error.code
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}
console.log(JSON.stringify({ ...report, cleaned: !existsSync(dir) }))
