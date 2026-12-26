# NestJS 实战课

[在线阅读](https://murmureeee.github.io/nest-course/) · [环境准备](docs/guide/index.md) · [从 01.01 开始](docs/nest/01/01.md) · [学习路线](docs/roadmap/index.md) · [常见问题](docs/guide/handbook.md)

一套给小团队自学的中文实战课。跟着 **WorkHub** 从单团队的工单接口走到多租户系统，最后把通用工程配置和模块提炼成自己的 **NestJS 启动脚手架 CLI**。

主线采用 NestJS 12、Fastify、Zod、Prisma、PostgreSQL 和 Vitest，使用 pnpm、严格 TypeScript、Oxlint 和 Oxfmt。

## 学习顺序

只学主线即可毕业。已开放 01～05 共 45 课，06 为规划大纲。

| 主线 | 交付内容 | 进度 |
| --- | --- | --- |
| [01 NestJS 核心上手](docs/roadmap/01.md) | 单团队工单与成员接口 | [8 课参考工程](examples/workhub-01/) |
| [02 深入 DI、请求管道与测试](docs/roadmap/02.md) | 可替换的服务、访问检查、日志与测试 | [9 课参考工程](examples/workhub-02/) |
| [03 数据库与多租户建模](docs/roadmap/03.md) | 持久化、分页与并发领取 | [10 课参考工程](examples/workhub-03/) |
| [04 认证、授权与多租户隔离](docs/roadmap/04.md) | 登录、租户切换、角色与数据隔离 | [7 课参考工程](examples/workhub-04/) |
| [05 工程化与生产能力](docs/roadmap/05.md) | 日志、缓存、队列与部署 | [11 课参考工程](examples/workhub-05/) |
| [06 毕业项目 · 自建脚手架 CLI](docs/roadmap/06.md) | 生成独立的 Minimal 或 Standard 工程并开发新业务 | 规划 8 课 |

- [进阶实战](docs/roadmap/extensions.md)有五个独立专题大纲，按需选择。起点为阶段 05 的完成版。
- [后端基础与核心原理](docs/concepts/index.md)有七个专题方向，附可独立运行的实验，随时查阅。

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
| `pnpm workhub:dev` | 启动阶段 01 参考工程，访问 `http://127.0.0.1:3000/health` |
| `pnpm test` | 运行 WorkHub 和独立实验的 Vitest 测试 |
| `pnpm check` | 检查类型、Lint、格式，运行测试并构建文档、检查死链 |

阶段 02～04 的启动准备见各阶段目录。03 和 04 的数据库配置各自独立，自动化测试使用替身，真实数据库行为需另行验证。

## 仓库导航

- [主线教材](docs/nest/)与[阶段目录](docs/roadmap/)按学习顺序组织。各阶段的 [WorkHub 参考工程](examples/)供课后核对。
- [独立实验](labs/)配合 `examples/http`、`examples/node`、`examples/types` 等示例使用。[自动化测试](tests/)覆盖主线和保留的实验。
- [WorkHub 蓝图](docs/specs/workhub.md)、[CLI 蓝图](docs/specs/starter.md)、[工程规范](docs/specs/engineering.md)、[接口契约](docs/specs/api.md)和[写课原则](docs/specs/teaching.md)集中放在 `docs/specs/`。
