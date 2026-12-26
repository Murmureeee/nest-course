import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export type Files = Map<string, string>
const templates = fileURLToPath(new URL('../templates/', import.meta.url))

export async function load(folder: string, names: string[]): Promise<Files> {
  const files: Files = new Map()
  for (const name of names) {
    const source = resolve(templates, folder, name)
    const target = name === 'gitignore' ? '.gitignore' : name.replace(/\.tpl$/, '')
    files.set(target, (await readFile(source, 'utf8')).replaceAll('\r\n', '\n'))
  }
  return files
}

export async function minimal(name: string) {
  const files = await load('minimal', [
    'package.json',
    'tsconfig.json',
    'pnpm-workspace.yaml',
    '.env.example',
    'gitignore',
    'README.md',
    'src/app.ts',
    'src/main.ts',
    'src/http.ts',
    'src/features.ts',
    'tests/app.test.mjs',
  ])
  for (const [path, text] of files) files.set(path, text.replaceAll('tiny-service', name))
  return files
}

export async function writeProject(name: string, files: Files) {
  const dir = resolve(name)
  try {
    await mkdir(dir)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error('目录已存在，保留原文件。请换一个项目名')
    }
    throw error
  }
  for (const [path, text] of files) {
    const file = resolve(dir, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, text, { flag: 'wx' })
  }
  return dir
}
