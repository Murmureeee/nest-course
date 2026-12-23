# 工程规范与架构决策

## 运行环境

课程使用 pnpm Workspace、Node.js LTS、TypeScript 6 严格模式与 ESM。入门实验使用 Node 原生擦除类型功能，入口显式引用 .ts 文件。NestJS 项目在阶段 04 由学习者初始化，使用 NodeNext 编译、运行 JS，需开启装饰器与元数据并验证编译产物里的注入令牌。仅能擦除类型的加载方式无法直接运行带参数装饰器的应用。

| 决策 | 取舍与验收 |
| --- | --- |
| tsc 独立检查 | lint 只遍历选中的文件，`pnpm typecheck` 也覆盖课程测试和 Vue 组件 |
| Oxlint + oxlint-tsgolint | 限制危险 any 流动、未处理 Promise，关闭可能破坏 DI 的 consistent-type-imports。框架阶段检查实际注入 |
| Oxfmt | 单引号、无分号、两空格、LF、行宽 100、尾随逗号、`sortImports: true`。保留副作用导入顺序 |
| Vitest 与真实边界 | 纯逻辑走单元测试，用户可见行为走 HTTP 契约测试。先验证失败，再最小实现，通过后审查 |
| NodeNext 和 ESM | 路径别名必须能被运行时解析。在编译产物里启动，不依赖编辑器的路径提示 |

## 模块边界

`apps/api` 与 `apps/web` 在相应阶段创建。后端按 auth、users、tenants、tickets、orders 等业务拆分 Nest Module。其他模块只依赖公开导出的能力。Controller 解析 HTTP，Service 执行业务与事务，Policy 作资源授权，数据层限制查询范围。bootstrap 组装安全、文档和应用配置。公共装饰器与异常工具进入 common，数据库、Redis、邮件、队列和对象存储适配器进入 infrastructure。目录按需创建。

NestJS 12 + Fastify + Zod + Standard Schema。输入类型取自 z.input，验证后取 z.output。明确响应允许字段，输出序列化失败视为内部错误。前端 React + Vite、shadcn/ui（Radix）、Tailwind CSS v4、TanStack Query、Zustand。前端只消费公开契约，OpenAPI 与真实响应做兼容测试。切换租户时隔离缓存键和活动请求。

## 数据与可靠性

- PostgreSQL 表名为蛇形复数，字段为 snake_case。Prisma Model 用 PascalCase，属性用 camelCase，通过映射连接两端。优先 UUID v7、timestamptz、UTC 传输。金额采用最小货币单位或 Decimal 并明确货币与序列化方式。
- 开发使用 Prisma Migrate，部署只应用已审查的迁移。对存量数据明确回填、回滚或前向修复策略。设置必要的唯一约束、外键和索引，软删除和乐观锁逐表评估。
- 简单服务直接使用 Prisma。重复查询或租户策略集中时引入 Repository，复杂领域按需引入仓储接口。比较 Drizzle 和 TypeORM，避免万能 CRUD 基类。
- 将请求 ID 贯穿 Pino、AsyncLocalStorage 和外部调用。记录必要的租户、主体、路由模板、状态和耗时。密码、Cookie、Token 与连接串不得进入日志。审计独立记录谁在何时修改了什么。
- 后端测试按需使用 @nestjs/testing、Fastify inject、真实 HTTP、Testcontainers 和独立存储。Playwright 验证浏览器路径，k6 验证性能假设。不要用真实客户数据。
