import { renderMermaidSVG } from 'beautiful-mermaid'
import { defineConfig } from 'vitepress'

import { readJournal, record, save, summary } from '../../scripts/records.ts'
import { catalog } from './catalog.ts'

const lessons = catalog('courses/01')
const stages = catalog('roadmap')
const base = process.env['COURSE_BASE'] ?? '/'
export default defineConfig({
  base,
  lang: 'zh-CN',
  title: 'NestJS 工程课',
  description: '从第一条 HTTP 请求到 WorkHub 与 NestJS 企业级脚手架',
  head: [['link', { rel: 'icon', href: base + 'nest-lab.svg' }]],
  lastUpdated: false,
  themeConfig: {
    logo: '/nest-lab.svg',
    nav: [
      { text: '学习路线', link: '/roadmap/' },
      { text: '第一阶段', link: '/courses/01/01', activeMatch: '/courses/' },
      { text: '项目规格', link: '/specs/' },
      { text: '学习指南', link: '/guide/' },
    ],
    sidebar: [
      {
        text: '入门',
        items: [
          { text: '开始学习', link: '/guide/' },
          { text: '备份与可选同步', link: '/guide/study' },
          { text: '知识地图', link: '/roadmap/' },
          { text: '术语与排错', link: '/guide/handbook' },
        ],
      },
      { text: '01　后端开发基础', items: lessons, collapsed: false },
      { text: '独立验收', items: [{ text: '评分与补练', link: '/assessments/phase-01' }] },
      {
        text: '全程大纲',
        collapsed: true,
        items: [...stages, { text: '毕业项目', link: '/roadmap/graduation' }],
      },
      {
        text: '项目与规范',
        collapsed: true,
        items: [
          { text: '课程规格', link: '/specs/' },
          { text: 'WorkHub', link: '/specs/workhub' },
          { text: 'NestJS 脚手架', link: '/specs/starter' },
          { text: '工程规范', link: '/specs/engineering' },
          { text: 'HTTP 契约', link: '/specs/api' },
          { text: '教学约定', link: '/specs/teaching' },
          { text: '独立自学与发布', link: '/specs/study' },
        ],
      },
    ],
    outline: { label: '本页内容', level: [2, 3] },
    docFooter: { prev: '上一节', next: '下一节' },
    sidebarMenuLabel: '课程目录',
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '切换外观',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索课程', buttonAriaLabel: '搜索课程' },
          modal: {
            noResultsText: '没有找到相关章节',
            resetButtonTitle: '清空',
            displayDetails: '显示详情',
            backButtonTitle: '返回',
            footer: { selectText: '打开', navigateText: '选择', closeText: '关闭' },
          },
        },
      },
    },
  },
  markdown: {
    lineNumbers: true,
    config(md) {
      const fallback = md.renderer.rules.fence
      md.renderer.rules.fence = (tokens, index, options, env, self) => {
        const token = tokens[index]
        if (token?.info.trim() === 'mermaid') {
          // Keep diagrams self-contained. Embedded font imports break offline reading.
          const svg = renderMermaidSVG(token.content, {
            bg: '#f4f4ef',
            fg: '#183740',
            accent: '#c44736',
            padding: 18,
            layerSpacing: 28,
            font: 'sans-serif',
          }).replace(/@import\s+url\([^)]+\);/g, '')
          const src = Buffer.from(svg).toString('base64')
          return (
            '<div class="diagram"><img alt="课程流程图" src="data:image/svg+xml;base64,' +
            src +
            '"></div>'
          )
        }
        return (
          fallback?.(tokens, index, options, env, self) ?? self.renderToken(tokens, index, options)
        )
      }
    },
  },
  vite: {
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/learning/**', '**/.artifacts/**'],
      },
    },
    plugins: [
      {
        name: 'local-learning-progress',
        apply: 'serve',
        configureServer(server) {
          const journalDir = process.env['NEST_COURSE_TEST_JOURNAL']
          server.middlewares.use((req, res, next) => {
            const path = req.url ?? ''
            if (!path.startsWith('/__study/')) return next()
            const host = req.headers.host ?? ''
            if (
              !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) ||
              req.headers['x-study'] !== '1' ||
              (req.headers.origin && req.headers.origin !== 'http://' + host)
            ) {
              res.statusCode = 403
              res.end()
              return
            }
            res.setHeader('cache-control', 'no-store')
            res.setHeader('content-type', 'application/json')
            try {
              let journal = readJournal(journalDir)
              if (req.method === 'POST' && req.headers.origin === 'http://' + host) {
                const id = path.slice('/__study/'.length)
                journal = record(journal, id, 'read')
                save(journal, journalDir)
              } else if (req.method !== 'GET' || path !== '/__study/summary') {
                res.statusCode = 405
                res.end()
                return
              }
              res.end(JSON.stringify(summary(journal)))
            } catch {
              res.statusCode = 400
              res.end('{}')
            }
          })
        },
      },
    ],
  },
})
