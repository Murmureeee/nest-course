---
name: verify-student
description: 验证免登录自学、独立自评、个人仓库和可选的进度同步与任务看板。改动 student 命令、个人数据或 GitHub 任务模板后使用。
---

# 独立自学专项验收

先看[功能索引](features/README.md)。在仓库根目录确认 git status、Node 24.12+、pnpm 11.21.0。首次运行 pnpm install --frozen-lockfile。在无 Git、无个人文件的临时副本执行 pnpm student:doctor 和 pnpm student:tasks，按大纲绑定检查版本、依赖、任务和出现位置。先从课程导读进入环境准备，检查免登录本机与个人仓库入口，验证已有仓库可直接继续。按环境页逐条验证目录、工具版本、依赖、输出和改字重跑。核对任务总览、实际模板和命令一致。只使用隔离副本。自动验证不需要登录、AI 或在线服务。

## 启动与操作

- 先运行 pnpm test tests/student.test.ts。涉及 Git 的用例需要 Git 2.38+。核对实际通过数，跳过项单独报告。测试在临时目录运行真实 CLI 和本地裸仓库，不能将目标换成学习者目录。
- 站点、HTTP 与浏览器按 [verify-course](../verify-course/SKILL.md) 运行。保留初始练习的失败证据，分开运行 pnpm practice、pnpm assess、pnpm practice:node 和 pnpm assess:node。类型练习与容器分开运行 `pnpm practice:types`、`pnpm assess:types`、`pnpm practice:ioc`、`pnpm assess:ioc`。另跑 `pnpm practice:ts`、`pnpm assess:ts`、`pnpm practice:nest`、`pnpm assess:nest`。不得用参考实现把起点改成通过。
- 真实 GitHub 操作限已授权的仓库、用户和看板。先读身份、可见性、任务与字段快照。不要为测试向真实档案写进度、成绩或样例任务。没有授权时只做本机验证。

## 证据与清理

记录各命令退出码、失败断言、进度文件白名单、恢复前后比对、API 回读和 CI。浏览器证据由课程验收生成。个人快照仅留本机忽略目录。临时目录由测试 finally 或 afterEach 清理。只关闭自己启动的进程。真实资源不作为测试垃圾删除。
