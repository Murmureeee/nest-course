import { renderMermaidSVG } from 'beautiful-mermaid'
import { defineConfig } from 'vitepress'

const base = process.env['COURSE_BASE'] ?? '/'

const nestStage01 = [
  { text: '01.01 认识 NestJS 与创建工程', link: '/nest/01/01' },
  { text: '01.02 Controller 与查询路由', link: '/nest/01/02' },
  { text: '01.03 Controller 与增改删', link: '/nest/01/03' },
  { text: '01.04 Service 与依赖注入（DI）', link: '/nest/01/04' },
  { text: '01.05 Module 与跨模块协作', link: '/nest/01/05' },
  { text: '01.06 DTO 与 Zod 请求校验', link: '/nest/01/06' },
  { text: '01.07 内置异常与错误响应', link: '/nest/01/07' },
  { text: '01.08 阶段复盘与综合练习', link: '/nest/01/08' },
]

const nestStage02 = [
  { text: '02.01 Provider 注册与构造函数注入', link: '/nest/02/01' },
  { text: '02.02 自定义 Provider 与 Token', link: '/nest/02/02' },
  { text: '02.03 Provider 作用域与实例共享', link: '/nest/02/03' },
  { text: '02.04 环境变量与 Zod 配置校验', link: '/nest/02/04' },
  { text: '02.05 动态模块与 useFactory', link: '/nest/02/05' },
  { text: '02.05（续）@nestjs/config 与 .env', link: '/nest/02/05-config' },
  { text: '02.06 请求生命周期与参数校验', link: '/nest/02/06' },
  { text: '02.07 Middleware 与请求编号', link: '/nest/02/07' },
  { text: '02.08 Guard 与角色权限', link: '/nest/02/08' },
  { text: '02.09 自定义装饰器与角色元数据', link: '/nest/02/09' },
  { text: '02.10 自定义 Pipe 与路径参数校验', link: '/nest/02/10' },
  { text: '02.11 自定义参数装饰器与操作者', link: '/nest/02/11' },
  { text: '02.12 Interceptor 与请求超时控制', link: '/nest/02/12' },
  { text: '02.13 Exception Filter 与错误响应', link: '/nest/02/13' },
  { text: '02.14 Vitest 入门与 Pipe 单元测试', link: '/nest/02/14' },
  { text: '02.15 Service 单元测试与依赖替换', link: '/nest/02/15' },
  { text: '02.16 Fastify inject 与端到端测试', link: '/nest/02/16' },
  { text: '02.17 综合练习 · 备注接口与权限测试', link: '/nest/02/17' },
]

const nestStage03 = [
  { text: '03.01 用 Docker 启动 PostgreSQL', link: '/nest/03/01' },
  { text: '03.02 SQL 读写、外键与关联查询', link: '/nest/03/02' },
  { text: '03.03 Prisma CLI 与数据库连接配置', link: '/nest/03/03' },
  { text: '03.04 Prisma 多租户关系建模', link: '/nest/03/04' },
  { text: '03.05 Prisma Migrate 与种子数据', link: '/nest/03/05' },
  { text: '03.06 Prisma 查询与分组统计', link: '/nest/03/06' },
  { text: '03.07 PrismaService 与异步详情查询', link: '/nest/03/07' },
  { text: '03.08 租户、成员与关联写入', link: '/nest/03/08' },
  { text: '03.09 工单统计与分页查询', link: '/nest/03/09' },
  { text: '03.10 事务与工单创建', link: '/nest/03/10' },
  { text: '03.11 条件更新与工单删除', link: '/nest/03/11' },
  { text: '03.12 PostgreSQL 行锁与并发写入', link: '/nest/03/12' },
  { text: '03.13 并发领取与冲突处理', link: '/nest/03/13' },
  { text: '03.14 用户与工单的数据源切换', link: '/nest/03/14' },
  { text: '03.15 异步 Service 与单元测试', link: '/nest/03/15' },
  { text: '03.16 PostgreSQL 集成测试', link: '/nest/03/16' },
]

const nestStage04 = [
  { text: '04.01 scrypt 密码哈希与校验', link: '/nest/04/01' },
  { text: '04.02 Prisma 分步迁移与旧账号回填', link: '/nest/04/02' },
  { text: '04.03 账号注册与登录校验', link: '/nest/04/03' },
  { text: '04.04 JWT 签发与验证', link: '/nest/04/04' },
  { text: '04.05 JwtAuthGuard 与登录身份', link: '/nest/04/05' },
  { text: '04.06 AsyncLocalStorage 请求上下文', link: '/nest/04/06' },
  { text: '04.07 TenantGuard 与公司成员校验', link: '/nest/04/07' },
  { text: '04.08 RBAC 与成员管理', link: '/nest/04/08' },
  { text: '04.09 工单权限与资源归属', link: '/nest/04/09' },
  { text: '04.10 PostgreSQL RLS 与数据隔离', link: '/nest/04/10' },
  { text: '04.11 Prisma 事务与租户隔离', link: '/nest/04/11' },
  { text: '04.12 Refresh Token 与会话轮换', link: '/nest/04/12' },
  { text: '04.13 多租户接口测试', link: '/nest/04/13' },
]

const nestStage05 = [
  { text: '05.01 Problem Details 与错误响应', link: '/nest/05/01' },
  { text: '05.02 OpenAPI 与接口契约测试', link: '/nest/05/02' },
  { text: '05.03 Pino 与请求日志', link: '/nest/05/03' },
  { text: '05.04 软删除与操作审计', link: '/nest/05/04' },
  { text: '05.05 Redis 读写与过期时间', link: '/nest/05/05' },
  { text: '05.06 Redis 缓存隔离与失效', link: '/nest/05/06' },
  { text: '05.07 BullMQ 队列与异步通知', link: '/nest/05/07' },
  { text: '05.08 定时任务与 HTTP 超时（选做）', link: '/nest/05/08' },
  { text: '05.09 Redis 登录限流', link: '/nest/05/09' },
  { text: '05.10 CORS 与浏览器跨域请求', link: '/nest/05/10' },
  { text: '05.11 健康检查与服务就绪', link: '/nest/05/11' },
  { text: '05.12 优雅停机与资源释放', link: '/nest/05/12' },
  { text: '05.13 Docker 镜像与部署验收', link: '/nest/05/13' },
]

// CLI 暂不列入课程目录，保留课次顺序供旧链接进入后翻页。
const cliLessons = [
  { text: 'CLI 01 命令行参数与退出码', link: '/nest/06/01' },
  { text: 'CLI 02 NestJS 最小模板与输入校验', link: '/nest/06/02' },
  { text: 'CLI 03 parseArgs 与交互问答', link: '/nest/06/03' },
  { text: 'CLI 04 模板读写与目录冲突保护', link: '/nest/06/04' },
  { text: 'CLI 05 预设与可选模块的组装', link: '/nest/06/05' },
  { text: 'CLI 06 组合测试与生成工程验收', link: '/nest/06/06' },
  { text: 'CLI 07 bin 入口与本地打包安装', link: '/nest/06/07' },
  { text: 'CLI 08 书签接口与自动化测试', link: '/nest/06/08' },
]

function advancedTopic(number: string, slug: string, title: string, lessons: string[]) {
  const link = '/extensions/' + slug
  return {
    text: number + '　' + title,
    link,
    collapsed: true,
    items: lessons.map((lesson, index) => {
      const id = String(index + 1).padStart(2, '0')
      return { text: `${number}.${id} ${lesson}`, link: `${link}/${id}` }
    }),
  }
}

const advancedTopics = [
  { text: '进阶怎么选？', link: '/roadmap/extensions' },
  advancedTopic('01', 'nest', 'NestJS 插件与自动发现', [
    '装饰器与类元数据',
    'DiscoveryService 与渠道发现',
    '动态模块与通知分发',
  ]),
  advancedTopic('02', 'architecture', '业务规则与依赖反转', [
    '多入口共享业务规则',
    '审批状态与领域模型',
    '策略模式与通知展示',
    '存储接口与依赖反转',
  ]),
  advancedTopic('03', 'distributed', '跨服务通知与可靠投递', [
    '模块边界与服务拆分',
    'HTTP 服务调用与超时',
    'RabbitMQ 投递与确认',
    'Outbox 与事务写入',
    '消息重试与幂等消费',
  ]),
  advancedTopic('04', 'realtime', '实时通信与消息推送', [
    '轮询与长轮询',
    'SSE 与单向推送',
    'WebSocket 与双向通信',
    '连接鉴权、租户隔离与重连',
    'MQTT 与设备接入',
    '通信协议选型与断线补偿',
  ]),
  advancedTopic('05', 'files', '文件上传与对象存储', [
    'Multipart 与上传限制',
    'S3 与对象存储',
    '预签名 URL 与客户端直传',
    '附件权限与安全下载',
    '分片上传与断点续传',
  ]),
  advancedTopic('06', 'performance', '性能调优与可观测性', [
    'P95 与延迟分布',
    'k6 与并发压测',
    'SQL 查询与连接池调优',
    'OpenTelemetry 与链路追踪',
    'Prometheus 与 Grafana 监控',
  ]),
]

const sidebar = [
  { text: '开始学习', link: '/' },
  { text: '环境准备', link: '/guide/' },
  { text: '学习路线', link: '/roadmap/' },
  { text: '01　NestJS 核心上手', collapsed: false, items: nestStage01 },
  { text: '02　依赖注入、请求处理与测试', collapsed: true, items: nestStage02 },
  { text: '03　数据库与多租户建模', collapsed: true, items: nestStage03 },
  { text: '04　认证、授权与多租户隔离', collapsed: true, items: nestStage04 },
  { text: '05　接口契约、可靠性与部署', collapsed: true, items: nestStage05 },
  {
    text: '进阶实战（选修）',
    collapsed: true,
    items: advancedTopics,
  },
  {
    text: '后端基础与核心原理',
    link: '/concepts/',
    collapsed: true,
    items: [
      { text: '对象引用与 TypeScript 类型收窄', link: '/concepts/language' },
      { text: 'Node.js 线程与流的背压', link: '/concepts/runtime' },
      { text: 'HTTP 条件请求与缓存', link: '/concepts/network' },
      { text: 'HTTP 参数与响应状态码', link: '/concepts/http' },
      { text: '共享状态与对象生命周期', link: '/concepts/design' },
      { text: 'Mini IoC 与循环依赖', link: '/concepts/ioc' },
      { text: 'Reflect 元数据与依赖注入', link: '/concepts/metadata' },
      { text: '索引、事务快照与 WAL', link: '/concepts/storage' },
      { text: 'JWT 身份与资源权限', link: '/concepts/security' },
      { text: '请求重试与幂等键', link: '/concepts/reliability' },
    ],
  },
]

// 离开第一章后，把侧栏的空间留给正在读的章节。
const readingSidebar = sidebar.map((section) =>
  section.items === nestStage01 ? { ...section, collapsed: true } : section,
)

export default defineConfig({
  base,
  lang: 'zh-CN',
  title: 'NestJS 实战课',
  description: '从第一条 HTTP 请求到交付多租户后端 WorkHub。',
  transformPageData({ relativePath, frontmatter }) {
    const index = cliLessons.findIndex(({ link }) => link + '.md' === '/' + relativePath)
    if (index < 0) return
    frontmatter['prev'] ??= cliLessons[index - 1] ?? false
    frontmatter['next'] ??= cliLessons[index + 1] ?? false
  },
  head: [
    ['link', { rel: 'icon', href: base + 'nest-lab.svg' }],
    // 首次排版前恢复目录宽度，确保长课的书签按正确的段落高度定位。
    [
      'script',
      {},
      `try {
        if (localStorage.getItem('workhub:sidebar-collapsed') === 'true')
          document.documentElement.classList.add('sidebar-collapsed')
      } catch {}`,
    ],
  ],
  lastUpdated: false,
  themeConfig: {
    logo: '/nest-lab.svg',
    nav: [
      { text: '首页', link: '/' },
      { text: '学习路线', link: '/roadmap/' },
      { text: '开始学习', link: '/nest/01/01' },
      {
        text: '项目资料',
        items: [
          { text: 'WorkHub 项目蓝图', link: '/specs/workhub' },
          { text: '工程技术栈规范', link: '/specs/engineering' },
          { text: 'HTTP 接口契约', link: '/specs/api' },
          { text: '写课与内容原则', link: '/specs/teaching' },
          { text: '常见问题与排错', link: '/guide/handbook' },
        ],
      },
      { text: 'GitHub', link: 'https://github.com/Murmureeee/nest-course' },
    ],
    sidebar: {
      '/extensions/': readingSidebar,
      '/concepts/': readingSidebar,
      '/roadmap/extensions.md': readingSidebar,
      '/nest/01/': sidebar,
      '/nest/': readingSidebar,
      '/roadmap/06.md': readingSidebar,
      '/specs/starter.md': readingSidebar,
      '/': sidebar,
    },
    notFound: {
      title: '没有找到这一页',
      quote: '如果你打开的是旧版课程书签，可从首页的学习路线或后端基础与核心原理重新进入。',
      linkText: '返回课程首页',
      linkLabel: '返回课程首页',
    },
    outline: { label: '本页目录', level: [2, 3] },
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
      const fallback = md.renderer.rules.fence
      md.renderer.rules.fence = (tokens, index, options, env, self) => {
        const token = tokens[index]
        if (token) token.info = token.info.replace(/^mjs\b/, 'js')
        if (token && /^mermaid(?:\s|$)/.test(token.info.trim())) {
          const caption = token.info.trim().slice('mermaid'.length).trim()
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
          const drawing = token.content.trimStart().startsWith('sequenceDiagram')
            ? svg.replaceAll('font-size="11"', 'font-size="13"')
            : svg
          const src = Buffer.from(drawing).toString('base64')
          const width = Number(svg.match(/width="([\d.]+)"/)?.[1] ?? 360)
          return (
            '<LessonDiagram caption="' +
            md.utils.escapeHtml(caption || '流程示意图') +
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
})
