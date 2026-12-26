import { globSync, readFileSync } from 'node:fs'

import { defineConfig } from 'vite'

const outDir = '.vitepress/dist'

// VitePress 1.6 的 preview 只传递端口。用 Vite 预览同一份多页站点，限定在本机。
export default defineConfig({
  base: process.env['COURSE_BASE'] ?? '/',
  appType: 'mpa',
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  plugins: [
    {
      name: 'course-404',
      configurePreviewServer({ middlewares }) {
        const pages = globSync('**/*.html', { cwd: outDir })
        const paths = new Set(pages.map((file) => '/' + file.replaceAll('\\', '/')))
        const missing = readFileSync(outDir + '/404.html')
        // 静态资源已优先处理，Vite 也已把目录与无后缀的课次地址补成 .html。
        return () => {
          middlewares.use((req, res, next) => {
            if (paths.has(req.url ?? '')) return next()
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
            res.end(missing)
          })
        }
      },
    },
  ],
})
