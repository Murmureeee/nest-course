# 学习路线

整门课只围绕两件真实交付推进：**一个从简单长到复杂的多租户工单系统（WorkHub）**，以及**一套从实战中提炼出来的 NestJS 启动脚手架 CLI**。

## 为什么多租户贯穿全程却不会变乱？

很多教程一上来就堆“用户 + 公司 + 角色 + JWT + 行级隔离”，导致初学者连最基本的 Controller 和 Service 都没写顺就被业务复杂度淹没了。

我们的做法是**领域贯穿，复杂度分层**——像真实创业公司演进系统一样分阶段长出来：

```mermaid WorkHub 的 6 阶段演进路线：先用单团队业务学会 NestJS 核心，再逐层叠加数据库、多租户、工程化与脚手架。
graph LR
  A[01 核心上手<br/>内存工单 CRUD] --> B[02 深入 DI 与管道<br/>拦截/守卫/测试]
  B --> C[03 数据库建模<br/>Prisma + 多租户表]
  C --> D[04 认证与隔离<br/>JWT + RBAC + RLS]
  D --> E[05 生产工程化<br/>契约/日志/Redis/队列]
  E --> F[06 毕业项目<br/>自建脚手架 CLI]
```

- **阶段 01～02**：只做单团队工单（`Tickets`）和成员（`Users`），**完全不提多租户、不碰登录**，100% 专心吃透 NestJS 核心积木。
- **阶段 03**：接入 PostgreSQL + Prisma，此时才顺理成章引入“多家公司共用平台”，表结构长出 `Tenant`、`Membership` 和工单的 `tenantId`。
- **阶段 04**：在前三阶段扎实的基础上，集中攻克认证授权和多租户隔离（JWT、RBAC、`AsyncLocalStorage` 上下文、PostgreSQL RLS）。
- **阶段 05**：给跑通的多租户系统补齐生产级工程底座（统一错误契约、OpenAPI、结构化日志、Redis 隔离缓存、BullMQ 异步任务、Docker 部署）。
- **阶段 06**：把 WorkHub 的业务代码剥离掉，将经过实战验证的通用底座抽成属于你自己的脚手架 CLI。

## 6 个主线阶段

| 阶段 | 状态 | 学完掌握什么 | WorkHub 阶段成果 |
| --- | --- | --- | --- |
| [01 NestJS 核心上手](./01.md) | 已开放（8 课） | CLI 与热重载、Controller 完整 CRUD、Service 与 DI、Module 跨模块、Zod DTO 校验、内置异常 | 内存版工单与成员 API 完整跑通 |
| [02 深入 DI、请求管道与测试](./02.md) | 已开放（9 课） | Custom Providers、动态模块、Config 配置、请求生命周期（Middleware/Guard/Pipe/Interceptor/Filter/自定义装饰器）、单元与 e2e 测试 | 具备配置、请求日志、守卫和自动化测试的模块化应用 |
| [03 数据库与多租户建模](./03.md) | 已开放（10 课） | Docker + PostgreSQL SQL 与 `EXPLAIN`、Prisma 7 查询/N+1/`$queryRaw`、多租户建模与无损迁移、Offset/游标分页、事务隔离与行锁并发 | 告别内存数组，打牢 SQL/ORM 基础并建立多租户表结构 |
| [04 认证、授权与多租户隔离](./04.md) | 已开放（7 课） | `scrypt` 密码哈希、JWT + Refresh Token 轮换防重放、三层全局守卫、`AsyncLocalStorage` 租户上下文、RBAC + 归属授权、PostgreSQL RLS | 多公司成员登录、切换工作区、应用层 + 数据库双保险隔离 |
| [05 工程化与生产能力](./05.md) | 规划中（9 课） | RFC 9457 错误契约、OpenAPI、Pino 日志、软删除与审计日志、Redis 基础与缓存隔离、BullMQ 队列、Cron 与 HTTP 容错、优雅停机与 Docker | 升级为可观测、可扩展的生产级后端 |
| [06 毕业项目：自建脚手架 CLI](./06.md) | 规划中（6 课） | Node.js CLI 基础、提炼工程模板、交互与参数化 CLI、冲突校验、生成物自动化验证 | 交付自己的 `create-nest-app` 快速启动工具 |

## 进阶架构与高阶专题（选修 Extensions）

走完主线 01～06 后，如需要深入中大型团队与高并发场景的架构设计与技术栈，可按需选修以下 4 个专题（详见 [进阶架构与高阶专题](./extensions.md)）：

| 专题 | 核心架构理念与技术栈 |
| --- | --- |
| [专题 A · 企业架构演进](./extensions.md#专题-a-·-企业架构演进与领域建模) | Repository 抽象与 ORM 选型、六边形架构、轻量 DDD / CQRS、模块化单体边界 |
| [专题 B · 分布式一致性与微服务](./extensions.md#专题-b-·-分布式一致性与微服务) | 幂等键、分布式锁、Transactional Outbox、RabbitMQ / gRPC 拆分通知服务 |
| [专题 C · 实时通信与文件存储](./extensions.md#专题-c-·-实时通信与文件存储) | WebSocket 实时推送（按租户隔离房间）、S3 / MinIO 附件预签名上传与鉴权 |
| [专题 D · 性能、可观测性与 CI/CD](./extensions.md#专题-d-·-性能调优、可观测性与-ci-cd) | PostgreSQL `EXPLAIN ANALYZE`、k6 压测、OpenTelemetry / Prometheus / Grafana、自动发布与回滚 |

## 前置基础与原理（按需查阅）{#前置基础与原理}

如果你对某些底层前提不熟，随时可以去左侧折叠菜单的「前置基础与原理」补课，不需要全部读完才开始学 NestJS：

- **HTTP 还不熟**（状态码、请求体、分页、并发冲突）→ [01.01 HTTP 响应](../courses/01/01.md)
- **Node.js 底层原理**（事件循环、异步错误、Stream、优雅停机）→ [02.01 内存与流式导出](../courses/02/01.md)
- **TypeScript 语法、泛型与装饰器元数据** → [03.01 第一份 TS 配置](../courses/03/start.md)
- **想看懂 NestJS 容器底层怎么解析依赖** → [Mini IoC 容器实现](../courses/05/01.md)
