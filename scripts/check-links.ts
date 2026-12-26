import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

const root = resolve('docs/.vitepress/dist')
const base = process.env['COURSE_BASE'] ?? '/'

if (!existsSync(join(root, 'index.html'))) {
  throw new Error('未找到构建产物 docs/.vitepress/dist/index.html，请先运行 pnpm build')
}

const downloads = new Set<string>()
const pages = new Map<string, string>()
for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  if (file.endsWith('.tgz')) downloads.add(base + file.split(sep).join('/'))
  if (!file.endsWith('.html')) continue
  const full = join(root, file)
  const routePath = base + relative(root, full).split(sep).join('/')
  pages.set(routePath, readFileSync(full, 'utf8'))
}

const origin = 'https://course.local'
const anchors = new Map(
  [...pages].map(([file, html]) => [
    file,
    new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1] ?? '')),
  ]),
)

const broken: string[] = []
for (const [from, html] of pages) {
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    if (!href || href.startsWith('mailto:')) continue
    const url = new URL(href, origin + from)
    if (url.origin !== origin) continue
    const path = decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '')
    const hash = decodeURIComponent(url.hash.slice(1))
    if (!hash && downloads.has(path)) continue
    if (!path.startsWith(base) || !pages.has(path) || (hash && !anchors.get(path)?.has(hash))) {
      broken.push(`${from} -> ${href}`)
    }
  }
}

if (broken.length > 0) {
  throw new Error(`发现 ${broken.length} 处站内死链：\n${broken.join('\n')}`)
}

console.log(`站内链接检查通过：共检查 ${pages.size} 个页面，无死链。`)
