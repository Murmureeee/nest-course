# NestJS 实战课

**[在线阅读](https://murmureeee.github.io/nest-course/)** · [直接开始 01.01](docs/nest/01/01.md) · [6 阶段学习路线](docs/roadmap/index.md) · [环境准备](docs/guide/index.md)

这是一套面向实战的 NestJS 中文学习笔记与动手仓库：**用持续演进的多租户工单系统 WorkHub 贯穿学习，最后把通用工程底座抽成你自己的 NestJS 启动脚手架 CLI。**

核心技术栈：**NestJS 12 + Fastify + Zod + Prisma + PostgreSQL + Vitest**。

## 课程结构

- **主线实战（6 个阶段）**：
  - [01 NestJS 核心上手](docs/roadmap/01.md)（已开放，8 课）→ CLI 与热重载、Controller 完整 CRUD、Service 与 DI、Module 跨模块、Zod DTO 校验、内置异常（参考工程见 [`examples/workhub-01`](examples/workhub-01/)）
  - [02 深入 DI、请求管道与测试](docs/roadmap/02.md)（已开放，9 课）→ 自定义 Provider、动态模块与 Config 校验、请求生命周期、Middleware/Guard/Pipe/Interceptor/Filter、Vitest + `@nestjs/testing`（参考工程见 [`examples/workhub-02`](examples/workhub-02/)）
  - [03 数据库与多租户建模](docs/roadmap/03.md)（已开放，10 课）→ Docker + PostgreSQL SQL 与 `EXPLAIN`、Prisma 7 查询/消灭 N+1/`$queryRaw`、多租户核心表与联合索引、无损迁移、Offset/游标分页、事务隔离与行锁并发防重（参考工程见 [`examples/workhub-03`](examples/workhub-03/)）
  - [04 认证、授权与多租户隔离](docs/roadmap/04.md)（已开放，7 课）→ `scrypt` 密码哈希、`jose` JWT + Refresh Token 轮换防重放、三层全局守卫、`AsyncLocalStorage` 租户上下文、RBAC + 资源归属与 PostgreSQL RLS（参考工程见 [`examples/workhub-04`](examples/workhub-04/)）
  - [05 工程化与生产能力](docs/roadmap/05.md)（规划中）
  - [06 毕业项目：自建脚手架 CLI](docs/roadmap/06.md)（规划中）
- **进阶架构与高阶专题（选修）**：[企业架构演进（六边形 / DDD / CQRS）、分布式一致性与微服务（Outbox / RabbitMQ / gRPC）、WebSocket & S3/MinIO、k6 与 OpenTelemetry 可观测性](docs/roadmap/extensions.md)
- **前置基础与原理（按需查阅）**：保留了 HTTP（12 课）、Node.js（11 课）、TypeScript 与装饰器（14 课）及 Mini IoC 源码实验，不用全部读完才学 NestJS，卡住随时回查即可。

## 快速开始

需要 **Node.js 24+** 和 **pnpm 11.x**。

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

常用命令：

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 本地启动课程文档站（`http://127.0.0.1:5173`） |
| `pnpm workhub:dev` | 热重载启动阶段 01 参考版 WorkHub（`http://127.0.0.1:3000`） |
| `pnpm workhub02:dev` | 热重载启动阶段 02 参考版 WorkHub（`http://127.0.0.1:3000`） |
| `pnpm workhub03:dev` | 热重载启动阶段 03 参考版 WorkHub（需本地 Postgres，详见 `examples/workhub-03`） |
| `pnpm workhub04:dev` | 热重载启动阶段 04 参考版 WorkHub（完整认证 + 多租户隔离 + RLS） |
| `pnpm test` | 运行仓库里的自动化测试（含 WorkHub 阶段 01 接口测试） |
| `pnpm check` | 运行类型检查、Lint、格式、测试、文档构建与站内死链检查 |

## 仓库目录

```text
docs/
  nest/01/            # 主线第 01 章：NestJS 核心上手（8 课）
  nest/02/            # 主线第 02 章：深入 DI、请求管道与测试（9 课）
  nest/03/            # 主线第 03 章：数据库与多租户建模（10 课）
  nest/04/            # 主线第 04 章：认证、授权与多租户隔离（7 课）
  roadmap/            # 6 阶段学习路线
  courses/            # 前置基础与底层原理（HTTP / Node / TS / Mini IoC）
  guide/              # 环境准备与基础补读手册
  specs/              # WorkHub 与脚手架蓝图、工程规范
examples/
  workhub-01/         # 阶段 01 完整可运行参考工程（NestJS 12 + Fastify + Zod）
  workhub-02/         # 阶段 02 完整可运行参考工程（进阶 DI + 请求管道 + 测试）
  workhub-03/         # 阶段 03 完整可运行参考工程（PostgreSQL + Prisma 7 多租户建模）
  workhub-04/         # 阶段 04 完整可运行参考工程（JWT + RBAC + AsyncLocalStorage + RLS）
  http/ node/ types/  # 前置基础可运行示例
tests/                # 自动化测试（含 WorkHub 阶段 01 接口测试）
```
