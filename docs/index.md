---
aside: false
outline: false
pageClass: course-start
---

# NestJS 实战课

这是一套面向实战的 NestJS 中文学习笔记与动手课程：**用一个持续演进的 WorkHub 后端系统贯穿全程，最后把通用工程底座抽成你自己的 NestJS 启动脚手架 CLI。**

技术栈采用现代组合：**NestJS 12 + Fastify + Zod + Prisma + PostgreSQL + Vitest**。

<div class="start-actions">

[直接进入 01.01：创建 WorkHub 工程 →](./nest/01/01.md)

第一次使用先花 3 分钟看[环境准备](./guide/index.md)和[6 阶段学习路线](./roadmap/index.md)。

</div>

## 怎么学这套课

1. **跟着敲，而不是只看概念。** 主线每一课都只解决 1 个清晰问题，学完概念立刻写进你自己的 `WorkHub` 项目里，在热重载下发请求看到真实效果。
2. **先跑通单团队业务，再平滑升级到多租户。** 阶段 01～02 专心学 NestJS 本身（完整 CRUD、DI、模块、管道、测试），阶段 03 接上数据库长出多租户模型，阶段 04 做认证与租户隔离，阶段 05 补工程化，阶段 06 抽脚手架——绝不把复杂约束压到入门第一周。
3. **卡壳时对照参考实现。** 每个已开放阶段都在 `examples/` 里放了完整可运行的参考工程（例如阶段 01 对应 `examples/workhub-01`），遇到报错或写不下去时直接跑一遍对比即可。
4. **基础薄弱可以随时回查。** 左侧折叠的「前置基础与原理」保留了 HTTP、Node.js、TypeScript/装饰器 和 Mini IoC 教程，**不必先读完 30 多课再碰 NestJS**，哪里卡住回看哪一节就行。

## 6 个阶段全貌

| 阶段 | 状态 | 核心目标 | WorkHub 进展 |
| --- | --- | --- | --- |
| [01 NestJS 核心上手](./roadmap/01.md) | 已开放（8 课） | CLI 与热重载、Controller 完整 CRUD、Service 与 DI、Module 跨模块、Zod DTO 校验、内置异常 | 内存版工单与成员服务完整可跑 |
| [02 深入 DI、请求管道与测试](./roadmap/02.md) | 已开放（9 课） | Custom Provider、动态模块、Config 配置、请求生命周期（Middleware/Guard/Pipe/Interceptor/Filter）、单元与 e2e 测试 | 补齐配置、日志拦截器、守卫与测试 |
| [03 数据库与多租户建模](./roadmap/03.md) | 已开放（10 课） | PostgreSQL SQL 与 `EXPLAIN`、Prisma 7 查询与消灭 N+1、多租户建模、双分页、事务隔离与行锁并发 | 数据落库，打牢数据库基础并引入 `Tenant` / `Membership` 多租户模型 |
| [04 认证、授权与多租户隔离](./roadmap/04.md) | 已开放（7 课） | 密码哈希、JWT + Refresh 轮换防重放、RBAC、`AsyncLocalStorage` 租户上下文、PostgreSQL RLS | 多公司安全隔离，跨租户绝不串数据 |
| [05 工程化与生产能力](./roadmap/05.md) | 规划中 | RFC 9457、OpenAPI、Pino、软删除与审计日志、Redis 基础与缓存、BullMQ、Cron 与容错、Docker | 升级为生产级多租户后端 |
| [06 毕业项目：自建脚手架 CLI](./roadmap/06.md) | 规划中 | Node.js CLI 基础、剥离业务逻辑、提炼通用模板、开发交互式/参数化 CLI | 交付自己的 NestJS 快速启动脚手架 |

> 主线走完后，还规划了 4 个可按需单学的 **[进阶架构与高阶专题](./roadmap/extensions.md)**（六边形架构 / DDD / CQRS、幂等键 / Outbox / RabbitMQ & gRPC 微服务、WebSocket + S3/MinIO、k6 压测与 OpenTelemetry 可观测性），不阻塞主线节奏。
