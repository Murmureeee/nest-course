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
  { text: '02.01 深入自定义 Provider', link: '/nest/02/01' },
  { text: '02.02 动态模块与作用域', link: '/nest/02/02' },
  { text: '02.03 Config 配置与启动校验', link: '/nest/02/03' },
  { text: '02.04 请求生命周期全景', link: '/nest/02/04' },
  { text: '02.05 Middleware 与 Guard 实战', link: '/nest/02/05' },
  { text: '02.06 自定义 Pipe 与参数装饰器', link: '/nest/02/06' },
  { text: '02.07 Interceptor 与 RxJS 实用子集', link: '/nest/02/07' },
  { text: '02.08 Exception Filter 全局异常格式', link: '/nest/02/08' },
  { text: '02.09 单元测试与 e2e 测试', link: '/nest/02/09' },
]

const nestStage03 = [
  { text: '03.01 Docker Compose 启动 PostgreSQL', link: '/nest/03/01' },
  { text: '03.02 PostgreSQL 核心 SQL 与 EXPLAIN', link: '/nest/03/02' },
  { text: '03.03 接入 Prisma 7 与 PrismaModule', link: '/nest/03/03' },
  { text: '03.04 多租户核心表结构与索引设计', link: '/nest/03/04' },
  { text: '03.05 迁移、无损改表与幂等种子数据', link: '/nest/03/05' },
  { text: '03.06 Prisma 7 查询全攻略与消灭 N+1', link: '/nest/03/06' },
  { text: '03.07 从内存迁移到 Prisma CRUD', link: '/nest/03/07' },
  { text: '03.08 Offset 分页与游标分页实战', link: '/nest/03/08' },
  { text: '03.09 事务隔离级别、行锁与死锁基础', link: '/nest/03/09' },
  { text: '03.10 事务与并发防重（409 领取）', link: '/nest/03/10' },
]

const nestStage04 = [
  { text: '04.01 注册、密码哈希与登录', link: '/nest/04/01' },
  { text: '04.02 JWT 与 Refresh Token 轮换防重放', link: '/nest/04/02' },
  { text: '04.03 全局 AuthGuard 与 @Public()', link: '/nest/04/03' },
  { text: '04.04 多租户成员校验与 AsyncLocalStorage', link: '/nest/04/04' },
  { text: '04.05 RBAC 角色守卫与资源归属检查', link: '/nest/04/05' },
  { text: '04.06 数据库兜底：PostgreSQL RLS 实战', link: '/nest/04/06' },
  { text: '04.07 租户切换与跨租户访问测试', link: '/nest/04/07' },
]

const nestStage05 = [
  { text: '05.01 Problem Details 与请求编号', link: '/nest/05/01' },
  { text: '05.02 OpenAPI、Swagger 与契约测试', link: '/nest/05/02' },
  { text: '05.03 Pino 请求日志与脱敏', link: '/nest/05/03' },
  { text: '05.04 软删除与审计事务', link: '/nest/05/04' },
  { text: '05.05 Redis 键与过期时间', link: '/nest/05/05' },
  { text: '05.06 按租户缓存待领取数量', link: '/nest/05/06' },
  { text: '05.07 BullMQ 异步通知', link: '/nest/05/07' },
  { text: '05.08 定时巡查与 HTTP 超时', link: '/nest/05/08' },
  { text: '05.09 登录限流与 CORS', link: '/nest/05/09' },
  { text: '05.10 就绪检查与优雅停机', link: '/nest/05/10' },
  { text: '05.11 多阶段构建与 Compose 部署', link: '/nest/05/11' },
]

// 保留原网址，已有书签仍可直接打开独立课程。
const cliLessons = [
  { text: 'CLI 01 命令行入口、参数与退出状态', link: '/nest/06/01' },
  { text: 'CLI 02 提炼独立的 Minimal 模板', link: '/nest/06/02' },
  { text: 'CLI 03 问答和参数共用生成计划', link: '/nest/06/03' },
  { text: 'CLI 04 写入新目录与冲突保护', link: '/nest/06/04' },
  { text: 'CLI 05 组合 Standard 和可选模块', link: '/nest/06/05' },
  { text: 'CLI 06 验收生成的独立工程', link: '/nest/06/06' },
  { text: 'CLI 07 打包和本地安装 CLI', link: '/nest/06/07' },
  { text: 'CLI 08 用脚手架做书签服务', link: '/nest/06/08' },
]

function advancedTopic(number: string, slug: string, title: string, lessons: string[]) {
  const link = '/extensions/' + slug
  return {
    text: number + '　' + title,
    link,
    collapsed: true,
    items: lessons.map((lesson, index) => {
      const id = String(index + 1).padStart(2, '0')
      return { text: `进阶 ${number}.${id} ${lesson}`, link: `${link}/${id}` }
    }),
  }
}

const advancedTopics = [
  { text: '进阶怎么选？', link: '/roadmap/extensions' },
  advancedTopic('01', 'nest', 'NestJS 高级特性', [
    '自定义装饰器与元数据',
    'DiscoveryService 自动发现',
    '可配置模块与插件化设计',
  ]),
  advancedTopic('02', 'architecture', '企业架构与设计模式', [
    '业务复杂后如何拆分代码',
    '领域模型与业务规则',
    '常用设计模式实战',
    '六边形架构与依赖反转',
  ]),
  advancedTopic('03', 'distributed', '微服务与分布式系统', [
    '单体应用什么时候需要拆分',
    '服务间通信',
    'RabbitMQ 消息队列',
    '事务发件箱 Outbox',
    '消息重试与幂等消费',
  ]),
  advancedTopic('04', 'realtime', '实时通信与消息推送', [
    '轮询、长轮询与实时通信基础',
    'SSE 服务端事件推送',
    'WebSocket 双向通信',
    '连接鉴权、租户隔离与断线重连',
    'MQTT 发布订阅与设备接入',
    '不同通信方案的选型',
  ]),
  advancedTopic('05', 'files', '文件上传与对象存储', [
    '文件上传与 Multipart',
    '对象存储与 S3 基础',
    '预签名 URL 与客户端直传',
    '附件权限与安全下载',
    '大文件分片上传与断点续传',
  ]),
  advancedTopic('06', 'performance', '性能调优与可观测性', [
    '性能指标与瓶颈分析',
    'k6 压力测试',
    '数据库与连接池调优',
    'OpenTelemetry 链路追踪',
    'Prometheus 与 Grafana 监控',
  ]),
]

const sidebar = [
  { text: '开始学习', link: '/' },
  { text: '环境准备', link: '/guide/' },
  { text: '学习路线', link: '/roadmap/' },
  { text: '01　NestJS 核心上手', collapsed: false, items: nestStage01 },
  { text: '02　深入 DI、请求管道与测试', collapsed: true, items: nestStage02 },
  { text: '03　数据库与多租户建模', collapsed: true, items: nestStage03 },
  { text: '04　认证、授权与多租户隔离', collapsed: true, items: nestStage04 },
  { text: '05　工程化与生产能力', collapsed: true, items: nestStage05 },
  {
    text: '进阶实战（选修）',
    collapsed: true,
    items: advancedTopics,
  },
  {
    text: '独立实战项目（选修）',
    collapsed: true,
    items: [
      {
        text: '自建 NestJS 脚手架 CLI',
        link: '/roadmap/06',
        collapsed: false,
        items: cliLessons,
      },
    ],
  },
  {
    text: '后端基础与核心原理',
    collapsed: true,
    items: [
      { text: 'JavaScript 与 TypeScript', link: '/concepts/language' },
      { text: 'Node.js 与操作系统', link: '/concepts/runtime' },
      { text: '计算机网络与 HTTP', link: '/concepts/network' },
      { text: '软件设计与框架原理', link: '/concepts/design' },
      { text: '数据库与存储原理', link: '/concepts/storage' },
      { text: 'Web 安全与身份体系', link: '/concepts/security' },
      { text: '并发与系统可靠性', link: '/concepts/reliability' },
    ],
  },
]

// 选修课打开时，先收起主线第一章，给当前专题留出空间。
const electiveSidebar = sidebar.map((section) =>
  section.items === nestStage01 ? { ...section, collapsed: true } : section,
)

export default defineConfig({
  base,
  lang: 'zh-CN',
  title: 'NestJS 实战课',
  description:
    '从第一条 HTTP 请求到交付多租户后端 WorkHub。也可以单独学习如何编写 NestJS 脚手架 CLI。',
  head: [['link', { rel: 'icon', href: base + 'nest-lab.svg' }]],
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
          { text: '脚手架 CLI 蓝图', link: '/specs/starter' },
          { text: '工程技术栈规范', link: '/specs/engineering' },
          { text: 'HTTP 接口契约', link: '/specs/api' },
          { text: '写课与内容原则', link: '/specs/teaching' },
          { text: '常见问题与排错', link: '/guide/handbook' },
        ],
      },
      { text: 'GitHub', link: 'https://github.com/Murmureeee/nest-course' },
    ],
    sidebar: {
      '/extensions/': electiveSidebar,
      '/roadmap/extensions.md': electiveSidebar,
      '/nest/06/': electiveSidebar,
      '/roadmap/06.md': electiveSidebar,
      '/specs/starter.md': electiveSidebar,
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
