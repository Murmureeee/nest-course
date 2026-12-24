---
name: verify-course
description: 验证 nest-course 的 VitePress 课程站、真实 HTTP 示例与独立进度恢复。用于修改教材、示例、主题或验收规则后。
---

# 课程验收

从仓库根目录工作。先读 [功能清单](features/README.md)。查看 git status、node -v、pnpm -v 与 pnpm list -r --depth -1，确认浏览器路径，避免同时构建同一个 dist。首次安装用 pnpm install --frozen-lockfile。无需数据库。

先按教材复做示例，检查知识前置、关键代码、可见结果和换题任务。站点验收集中在内容定稿后进行。移动端默认使用 `pnpm check` 的自动结果，遇到阅读或操作障碍、自动检查失败或明确的移动端需求时再针对问题手查，避免逐页反复截图。

## 如何启动和确认就绪

- 自动验证运行 pnpm check。必须所有子命令退出 0。生产站使用已构建的静态页面，本地开发站使用隔离的临时学习档案。浏览器能点击、导航、搜索且刷新进度仍在才算就绪。
- 手工检查在不含个人文件的临时课程副本使用 pnpm dev，留意终端实际地址。先从「开始学习」辨认适合人群、基础、内容、当前作品、毕业目标和学法。点「环境准备」，分别核对本机免登录与自建私有仓库的说明，照页上命令检查版本、依赖、运行文件、改字重跑，再进入第一课切换请求场景。若标记已读失败，用 pnpm learn 检查当前记录，手工检查不要改学习者真实进度。
- API 首选 pnpm lab。它只绑定临时回环端口并核验八个请求。手动运行 pnpm example 前先确认 3100 未被占用，健康检查返回 JSON 后才继续。

## 证据与清理

保留 pnpm check 退出码、pnpm lab 的状态与请求 ID、.artifacts/verified.json 和 desktop、mobile、lesson 三张 PNG。自动检查用 finally 关闭浏览器、端口及临时目录。手工验证仅在自己启动的终端按 Ctrl+C。失败时保留日志与截图，修复后重跑。独立练习的 501 不影响基线验收，另跑 pnpm practice 和 pnpm practice:node 并如实报告。

阶段 02 运行 pnpm lab:node。保留两组字节、RSS、首块、总时间、取消后的源关闭结果和 node.png。测量条件见 features/node.md。

新增程序用 `pnpm test tests/types-basics.test.ts` 逐字重放并核对错误行。按站点清单检查短目录、插图与可切换的请求路径。阶段 03、04 运行 `pnpm lab:ts`、`pnpm lab:nest`。分别记录编译诊断、真实启动与两种请求入口，额外验证两种视口、课末到规划、旧网址与进度按内容恢复。在干净副本验证教学 CLI，不覆盖已有 apps/api 和 learning。

## 每次生成或重排

按[教学规范](../../../docs/specs/teaching.md)完成遮住后文的三页连读。先用临时试稿运行 pnpm review:lesson，再跑 pnpm test tests/contents.test.ts tests/route.test.ts tests/records.test.ts。确认倒序、跳课、未来依赖、提前验收、旧成绩错配与无效链接都有会失败的反例。新增选择词、别名和回链同步补测。课文目录只放实际开放的课，旧链接使用集中跳转。任务模板和直接前置均须在大纲绑定。检查公开文档的相对链接，不用维护任务充当学习前置。按 [站点清单](features/site.md) 运行根路径和部署前缀下的 pnpm check。同步变更还需 [独立自学验证](../verify-student/SKILL.md)。分开记录结构检查、实际运行、编者判断与尚无真人证据的部分。
