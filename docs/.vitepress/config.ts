import { renderMermaidSVG } from 'beautiful-mermaid'
import { defineConfig } from 'vitepress'

import { lessons, phases, stages, route } from '../../scripts/chapters.ts'
import { readJournal, record, save, summary } from '../../scripts/records.ts'
import { legacyPages } from './bookmarks.ts'

const stageNames: Record<string, string> = {
  '05': 'NestJS 核心源码',
  '06': 'PostgreSQL 基础',
  '15': 'DDD 与微服务',
}
const navItem = (row: (typeof lessons)[number]) => ({
  text: row.id + ' ' + row.shortTitle,
  link: row.link,
})
const start = { text: '开始学习', link: '/' }
const setup = { text: '环境准备', link: '/guide/' }
// 切换阶段时重建折叠状态，避免前几章仍然展开。
const sidebar = (current?: string) => [
  start,
  setup,
  ...phases.map((phase) => ({
    text: phase.id + '　' + (stageNames[phase.id] ?? phase.title),
    items: phase.lessons.map(navItem),
    collapsed: phase.id !== current,
  })),
  {
    text: '学习指南',
    collapsed: true,
    items: [
      { text: '练习与进度', link: '/guide/practice' },
      { text: '复习与面试', link: '/guide/review' },
      { text: '术语与排错', link: '/guide/handbook' },
      { text: '学习仓库与同步', link: '/guide/study' },
    ],
  },
  {
    text: '基础补读',
    collapsed: true,
    items: [
      { text: 'JavaScript 起步', link: '/guide/basics' },
      { text: '请求与存储', link: '/guide/http' },
      { text: '异步调度', link: '/guide/jobs' },
      { text: '流与字节', link: '/guide/stream' },
    ],
  },
  {
    text: '实验与实战',
    collapsed: true,
    items: [
      { text: 'Node.js 实验', link: '/guide/node' },
      { text: 'TypeScript 练习', link: '/guide/types' },
      { text: '实验环境与版本', link: '/guide/experiments' },
      { text: '初始化 WorkHub', link: '/guide/workhub' },
    ],
  },
  {
    text: '阶段自评',
    collapsed: true,
    items: phases.map(({ id, partial }) => ({
      text: '阶段 ' + id + (partial ? ' 专项自评' : ' 评分与补练'),
      link: '/assessments/phase-' + id,
    })),
  },
  {
    text: '全程大纲',
    collapsed: true,
    items: [
      { text: '学习路线', link: '/roadmap/' },
      ...stages.map((p) => ({
        text: p.id + ' ' + (stageNames[p.id] ?? p.title),
        link: '/roadmap/' + p.id,
      })),
      { text: '毕业项目', link: '/roadmap/graduation' },
    ],
  },
  {
    text: '项目与规范',
    collapsed: true,
    items: [
      { text: '课程规格', link: '/specs/' },
      { text: 'Node.js 阶段规格', link: '/specs/phase-02' },
      { text: 'TypeScript 阶段规格', link: '/specs/phase-03' },
      { text: 'NestJS 阶段规格', link: '/specs/phase-04' },
      { text: 'WorkHub', link: '/specs/workhub' },
      { text: 'NestJS 脚手架', link: '/specs/starter' },
      { text: '工程规范', link: '/specs/engineering' },
      { text: 'HTTP 契约', link: '/specs/api' },
      { text: '教学约定', link: '/specs/teaching' },
      { text: '独立自学与发布', link: '/specs/study' },
    ],
  },
]
const base = process.env['COURSE_BASE'] ?? '/'
const legacy = legacyPages(base)
// 原先的长标题被用作页首书签。拆行后让旧锚点继续落在同一个标题上。
const oldHeadings = new Map(
  lessons.map((row) => [
    row.id + ' ' + row.heading,
    '_' +
      (row.id + ' ' + row.title)
        .toLowerCase()
        .replace(/([a-z])，/g, '$1 ')
        .replace(/[，？]/g, '')
        .replace(/[. /]+/g, '-'),
  ]),
)
export default defineConfig({
  buildEnd({ outDir }) {
    legacy.write(outDir)
  },
  base,
  lang: 'zh-CN',
  title: 'NestJS 工程课',
  description: '从第一条 HTTP 请求到 WorkHub 与 NestJS 企业级脚手架',
  head: [['link', { rel: 'icon', href: base + 'nest-lab.svg' }]],
  lastUpdated: false,
  transformPageData(page) {
    const fm = page.frontmatter
    if (page.relativePath === 'index.md') {
      fm['course'] = lessons.map(({ id, link, heading }) => ({ id, link, heading }))
    }
    if (page.relativePath.startsWith('assessments/')) fm['pageClass'] = 'with-subtitle'
    const i = lessons.findIndex((r) => r.link.slice(1) + '.md' === page.relativePath)
    if (i < 0) {
      fm['prev'] ??= false
      fm['next'] ??= false
      return
    }
    fm['pageClass'] = 'with-subtitle'
    const row = lessons[i]!,
      next = route[i + 1]
    fm['lesson'] = { id: row.id, command: row.command }
    fm['prev'] = i ? navItem(lessons[i - 1]!) : setup
    fm['next'] = next
      ? next.path
        ? navItem(next)
        : { text: next.id + ' 起 · 课程大纲（未开放）', link: next.link }
      : { text: '毕业项目大纲', link: '/roadmap/graduation' }
  },
  themeConfig: {
    logo: '/nest-lab.svg',
    nav: [
      start,
      setup,
      { text: '学习路线', link: '/roadmap/' },
      {
        text: '已开放教材',
        activeMatch: '/courses/',
        items: phases.map((p) => ({
          text: p.id + ' ' + p.title + (p.partial ? '（部分开放）' : ''),
          link: p.lessons[0]!.link,
        })),
      },
      { text: '复习与面试', link: '/guide/review' },
    ],
    sidebar: {
      '/': sidebar(),
      ...Object.fromEntries(phases.map((p) => ['/courses/' + p.id + '/', sidebar(p.id)])),
    },
    outline: { label: '本页内容', level: [2, 3] },
    docFooter: { prev: '上一课', next: '下一课' },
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
      const heading = md.renderer.rules['heading_open']
      md.renderer.rules['heading_open'] = (tokens, index, options, env, self) => {
        const title = tokens[index + 1]?.content
        const old = tokens[index]?.tag === 'h1' && title && oldHeadings.get(title)
        const tag =
          heading?.(tokens, index, options, env, self) ?? self.renderToken(tokens, index, options)
        return old
          ? tag + '<span aria-hidden="true" id="' + md.utils.escapeHtml(old) + '"></span>'
          : tag
      }
      const fallback = md.renderer.rules.fence
      md.renderer.rules.fence = (tokens, index, options, env, self) => {
        const token = tokens[index]
        if (token && /^mermaid(?:\s|$)/.test(token.info.trim())) {
          const caption = token.info.trim().slice('mermaid'.length).trim()
          if (!caption) throw new Error('请在 mermaid 后写明沿图要看懂的关系')
          // Keep diagrams self-contained. Embedded font imports break offline reading.
          const svg = renderMermaidSVG(token.content, {
            bg: '#f4f4ef',
            fg: '#183740',
            accent: '#c44736',
            muted: '#31515c',
            padding: 14,
            surface: '#ffffff',
            border: '#89a8a3',
            line: '#537572',
            layerSpacing: 28,
            font: 'sans-serif',
          }).replace(/@import\s+url\([^)]+\);/g, '')
          // 时序消息默认比节点再小两号。图中用短标签，手机上消息和参与者同字号。
          const drawing = token.content.trimStart().startsWith('sequenceDiagram')
            ? svg.replaceAll('font-size="11"', 'font-size="13"')
            : svg
          const src = Buffer.from(drawing).toString('base64')
          const width = Number(svg.match(/width="([\d.]+)"/)?.[1] ?? 360)
          return (
            '<LessonDiagram caption="' +
            md.utils.escapeHtml(caption) +
            '" :width="' +
            Math.ceil(width) +
            '" src="data:image/svg+xml;base64,' +
            src +
            '" />'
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
            const redirect = legacy.target(path)
            if (redirect) {
              res.writeHead(302, { location: redirect }).end()
              return
            }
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
