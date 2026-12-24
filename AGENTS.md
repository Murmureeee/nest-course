# NestJS 实战课 · 协作约定

- 使用简体中文。修改文件前先核实 `git status` 与当前分支。
- **核心定位**：这是一套给小团队自学的 NestJS 实战课，用 **WorkHub**（从单团队工单平滑演进到多租户系统）贯穿全程，最终抽离出自己的 **NestJS 启动脚手架 CLI**。
- **技术栈默认**：NestJS 12 + Fastify + Zod（原生 `StandardSchemaValidationPipe`）+ Prisma + PostgreSQL + Vitest，使用 pnpm、TypeScript 严格模式、Oxlint 与 Oxfmt。
- **写课与改课原则**（详见 [docs/specs/teaching.md](docs/specs/teaching.md)）：
  - **每课只聚焦 1～2 个清晰概念**，代码跟着 WorkHub 增量演进，绝不提前塞入未学过的框架机制或重型工程契约。
  - **先正向讲懂，再动手敲进项目，最后配 1 个精准踩坑实验和轻量练习**，确保热重载下改完立刻能看到真实接口结果。
  - 所有示例代码、命令和接口响应必须实际运行验证，再写进教材。
- **变更验证**：改动代码或文档后运行 `pnpm check`（类型检查、Lint、格式、Vitest、VitePress 构建与死链检查），未运行的检查不要宣称通过。
