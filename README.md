# NestJS 实战课

[在线阅读](https://murmureeee.github.io/nest-course/) · [环境准备](docs/guide/index.md) · [从 01.01 开始](docs/nest/01/01.md) · [学习路线](docs/roadmap/index.md) · [常见问题](docs/guide/handbook.md)

一套给零基础自学者和小团队的中文实战课。跟着 **WorkHub** 从单团队的工单接口走到多租户系统，最后把服务部署起来，交给同事试用。

主线采用 NestJS 12、Fastify、Zod、Prisma、PostgreSQL 和 Vitest，使用 pnpm、严格 TypeScript、Oxlint 和 Oxfmt。

## 学习顺序

01～05 共 68 课，其中 05.08 定时任务可跳过。完成 [05.13 的 WorkHub 交付](docs/nest/05/13.md#delivery)即可毕业。学过旧版的同学可以[按已有功能接着学](docs/roadmap/index.md#resume)。

| 主线 | 交付内容 | 进度 |
| --- | --- | --- |
| [01 NestJS 核心上手](docs/roadmap/01.md) | 单团队工单与成员接口 | [8 课参考工程](examples/workhub-01/) |
| [02 依赖注入、请求处理与测试](docs/roadmap/02.md) | 可替换的服务、[配置模块](docs/nest/02/05-config.md)、访问检查、日志与测试 | [18 课参考工程](examples/workhub-02/) |
| [03 数据库与多租户建模](docs/roadmap/03.md) | 持久化、分页与并发领取 | [16 课参考工程](examples/workhub-03/) |
| [04 认证、授权与多租户隔离](docs/roadmap/04.md) | 登录、租户切换、角色与数据隔离 | [13 课参考工程](examples/workhub-04/) |
| [05 接口契约、可靠性与部署](docs/roadmap/05.md) | 日志、缓存、队列与部署 | [13 课参考工程](examples/workhub-05/) |

- [进阶实战](docs/roadmap/extensions.md)共 6 个专题、28 课，按需选学。[实时通信与消息推送](docs/extensions/realtime.md)和[文件上传与对象存储](docs/extensions/files.md)可以分开学。[选修示例](examples/advanced/)沿用 05 的模块和表结构，练习库和主线分开。
- [独立实战项目 · 自建 NestJS 脚手架 CLI](docs/roadmap/06.md)共 8 课，直接从[空目录](https://murmureeee.github.io/nest-course/nest/06/01.html)开始，无需准备 WorkHub。
- [后端基础与核心原理](docs/concepts/index.md)有七个可独立学习的专题。[新增实验](labs/concepts/)从同一份对象、一次请求讲到事务与重试。

## 独立选修 · 自建脚手架 CLI

[CLI 源码](packages/create-nest-kit/) · [下载本地安装包](https://murmureeee.github.io/nest-course/downloads/create-nest-kit-1.0.0.tgz) · [使用说明](packages/create-nest-kit/README.md) · [书签服务](graduation/bookmarks/)

在课程仓库根目录执行 `pnpm kit:pack` 可以重新打包，生成物位于 `docs/public/downloads`。如需验证两种预设和全选组合，请按 [CLI 06](docs/nest/06/06.md) 准备本机专用 PostgreSQL 与 Redis。

## 本地使用

仓库要求 Node.js 24.12.0 或以上，使用 pnpm 11.21.0。建议与 CI 一样使用 Node.js 26。安装后在仓库根目录执行命令。

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动本地文档站，默认地址为 `http://127.0.0.1:5173` |
| `pnpm preview` | 在 `pnpm build` 或 `pnpm check` 成功后，预览构建结果。默认地址是 `http://127.0.0.1:4173` |
| `pnpm workhub:dev` | 启动阶段 01 参考工程，访问 `http://127.0.0.1:3000/health` |
| `pnpm advanced:build` | 编译阶段 05 与六个进阶专题的示例，外部服务按专题单独启动 |
| `pnpm test` | 运行 WorkHub、CLI、书签与独立实验的测试 |
| `pnpm check` | 检查类型、Lint、格式，运行测试并构建文档、检查死链 |

阶段 02～05 的启动准备见各阶段目录。03、04、05 各用自己的练习库。应用测试中的替身与真实数据库验证分别说明，[05 参考工程](docs/roadmap/05.md#run)也能通过 Docker Compose 独立运行。

## 仓库导航

- [主线教材](docs/nest/)与[阶段目录](docs/roadmap/)按学习顺序组织。各阶段的 [WorkHub 参考工程](examples/)供课后核对。
- [独立实验](labs/)配合 `examples/http`、`examples/node`、`examples/types` 等示例使用。[自动化测试](tests/)覆盖主线和可离线运行的实验。
- [WorkHub 蓝图](docs/specs/workhub.md)、[CLI 蓝图](docs/specs/starter.md)、[工程规范](docs/specs/engineering.md)、[接口契约](docs/specs/api.md)和[写课原则](docs/specs/teaching.md)集中放在 `docs/specs/`。
