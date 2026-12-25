import { renderMermaidSVG } from 'beautiful-mermaid'
import { defineConfig } from 'vitepress'

const base = process.env['COURSE_BASE'] ?? '/'

const nestStage01 = [
  { text: '01.01 认识 NestJS 与创建工程', link: '/nest/01/01' },
  { text: '01.02 Controller 与路由（上）：查询', link: '/nest/01/02' },
  { text: '01.03 Controller 与路由（下）：增改删', link: '/nest/01/03' },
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
  { text: '04.07 租户切换与跨租户渗透测试', link: '/nest/04/07' },
]

const sidebar = [
  { text: '开始学习', link: '/' },
  { text: '环境准备', link: '/guide/' },
  { text: '学习路线', link: '/roadmap/' },
  {
    text: '01　NestJS 核心上手',
    collapsed: false,
    items: nestStage01,
  },
  {
    text: '02　深入 DI、请求管道与测试',
    collapsed: false,
    items: nestStage02,
  },
  {
    text: '03　数据库与多租户建模',
    collapsed: false,
    items: nestStage03,
  },
  {
    text: '04　认证、授权与多租户隔离',
    collapsed: false,
    items: nestStage04,
  },
  {
    text: '后续主线大纲（规划）',
    collapsed: false,
    items: [
      { text: '05 工程化与生产能力', link: '/roadmap/05' },
      { text: '06 毕业项目：自建脚手架 CLI', link: '/roadmap/06' },
      { text: '进阶架构与高阶专题（选修）', link: '/roadmap/extensions' },
    ],
  },
  {
    text: '前置基础与原理（按需查阅）',
    collapsed: true,
    items: [
      {
        text: 'HTTP 基础（12 课）',
        collapsed: true,
        items: [
          { text: '01.01 HTTP 响应', link: '/courses/01/01' },
          { text: '01.02 请求行与状态码', link: '/courses/01/02' },
          { text: '01.03 端口与本地服务', link: '/courses/01/03' },
          { text: '01.04 路径与查询参数', link: '/courses/01/04' },
          { text: '01.05 请求方法与分派', link: '/courses/01/05' },
          { text: '01.06 方法校验与 405', link: '/courses/01/06' },
          { text: '01.07 列表、筛选与分页', link: '/courses/01/07' },
          { text: '01.08 请求体与校验', link: '/courses/01/08' },
          { text: '01.09 并发创建与冲突', link: '/courses/01/09' },
          { text: '01.10 实例与状态隔离', link: '/courses/01/10' },
          { text: '01.11 阶段实验：工单服务', link: '/courses/01/11' },
          { text: '01.12 阶段复盘', link: '/courses/01/12' },
        ],
      },
      {
        text: 'Node.js 核心原理（11 课）',
        collapsed: true,
        items: [
          { text: '02.01 内存与流式导出', link: '/courses/02/01' },
          { text: '02.02 事件循环与微任务', link: '/courses/02/02' },
          { text: '02.03 CPU 阻塞与异步 I/O', link: '/courses/02/03' },
          { text: '02.04 异步异常捕获', link: '/courses/02/04' },
          { text: '02.05 并发控制与任务预算', link: '/courses/02/05' },
          { text: '02.06 Buffer 与编码', link: '/courses/02/06' },
          { text: '02.07 Stream 与背压', link: '/courses/02/07' },
          { text: '02.08 客户端断开与取消', link: '/courses/02/08' },
          { text: '02.09 连接复用与耗时', link: '/courses/02/09' },
          { text: '02.10 优雅停机', link: '/courses/02/10' },
          { text: '02.11 阶段复盘', link: '/courses/02/11' },
        ],
      },
      {
        text: 'TypeScript 与装饰器（14 课）',
        collapsed: true,
        items: [
          { text: '03.01 第一份 TS 配置', link: '/courses/03/start' },
          { text: '03.02 值与基本类型', link: '/courses/03/values' },
          { text: '03.03 函数签名', link: '/courses/03/functions' },
          { text: '03.04 对象与接口', link: '/courses/03/objects' },
          { text: '03.05 数组与集合', link: '/courses/03/arrays' },
          { text: '03.06 联合类型与收窄', link: '/courses/03/unions' },
          { text: '03.07 外部输入收窄', link: '/courses/03/01' },
          { text: '03.08 泛型与分页封装', link: '/courses/03/02' },
          { text: '03.09 判别联合与状态机', link: '/courses/03/03' },
          { text: '03.10 常量表与键值类型', link: '/courses/03/04' },
          { text: '03.11 依赖图与环检测', link: '/courses/03/05' },
          { text: '03.12 工厂与依赖注入', link: '/courses/03/factory' },
          { text: '03.13 装饰器机制', link: '/courses/03/decorators' },
          { text: '03.14 Reflect 元数据', link: '/courses/03/metadata' },
        ],
      },
      {
        text: '底层原理专题',
        collapsed: true,
        items: [{ text: 'Mini IoC 容器实现', link: '/courses/05/01' }],
      },
      {
        text: '补读与排错手册',
        collapsed: true,
        items: [
          { text: 'JavaScript 起步', link: '/guide/basics' },
          { text: 'HTTP 请求与存储', link: '/guide/http' },
          { text: '异步调度补读', link: '/guide/jobs' },
          { text: '流与字节补读', link: '/guide/stream' },
          { text: 'Node.js 实验参考', link: '/guide/node' },
          { text: 'TypeScript 练习参考', link: '/guide/types' },
          { text: '术语与排错手册', link: '/guide/handbook' },
        ],
      },
    ],
  },
  {
    text: '项目蓝图与约定',
    collapsed: true,
    items: [
      { text: 'WorkHub 多租户蓝图', link: '/specs/workhub' },
      { text: '毕业项目：脚手架蓝图', link: '/specs/starter' },
      { text: '工程技术栈规范', link: '/specs/engineering' },
      { text: 'HTTP 接口契约参考', link: '/specs/api' },
      { text: '写课与内容原则', link: '/specs/teaching' },
    ],
  },
]

export default defineConfig({
  base,
  lang: 'zh-CN',
  title: 'NestJS 实战课',
  description: '用 WorkHub 多租户后端系统贯穿学习 NestJS，最终沉淀自己的项目脚手架 CLI',
  head: [['link', { rel: 'icon', href: base + 'nest-lab.svg' }]],
  lastUpdated: false,
  themeConfig: {
    logo: '/nest-lab.svg',
    nav: [
      { text: '开始学习', link: '/' },
      { text: '环境准备', link: '/guide/' },
      { text: '学习路线', link: '/roadmap/' },
      { text: '开始第 1 课', link: '/nest/01/01' },
      { text: '前置基础', link: '/courses/01/01' },
    ],
    sidebar,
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
