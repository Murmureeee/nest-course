import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { bookmarks } from '../../scripts/chapters.ts'

// 已分发的网址只做跳转，不注册为课文，也不进入 VitePress 搜索。
export function legacyPages(base: string) {
  const redirects = new Map(
    Object.entries(bookmarks).map(([id, path]) => [
      'courses/' + id.replace('.', '/') + '.html',
      base + 'courses/' + path + '.html',
    ]),
  )
  return {
    target(url: string) {
      const [path, query] = url.split(/\?(.*)/)
      if (!path?.startsWith(base)) return
      const target = redirects.get(path.slice(base.length).replace(/(?:\.html)?$/, '.html'))
      return target && target + (query ? '?' + query : '')
    },
    write(outDir: string) {
      for (const [page, target] of redirects) {
        const file = join(outDir, page)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(
          file,
          `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="robots" content="noindex"><title>前往本课</title>
<a href="${target}">打开本课的新地址</a>
<script>location.replace(document.querySelector('a').href + location.search + location.hash)</script></html>`,
        )
      }
    },
  }
}
