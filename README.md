# NestJS 工程课

**[打开在线课程](https://murmureeee.github.io/nest-course/)** · [直接进入第一课](https://murmureeee.github.io/nest-course/courses/01/01.html) · [学习路线](https://murmureeee.github.io/nest-course/roadmap/) · [自学指南](https://murmureeee.github.io/nest-course/guide/)

**第一次学编程也能开始。** 先打开 [01.01](docs/courses/01/01.md)，在课程网页上试「用户 99」和「停止服务」。两次都看不到姓名，为什么只有一次收到 404？能解释这一点，第一次学习就可以停下。接下来再学[怎样打开终端](docs/guide/index.md)和[读懂几行 JavaScript](docs/guide/basics.md)。

课程从 HTTP 请求讲到 Node.js，再逐步建设 WorkHub 和仅生成 NestJS 后端的项目脚手架。中文教材与可运行实验放在同一个 pnpm Workspace。

**本版教材**　阶段 01 后端开发基础 12 课，阶段 02 Node.js 核心原理 11 课，阶段 03 TypeScript 进阶与元编程 9 课，阶段 04 NestJS 基础开发 10 课，共 42 课。各有示例、独立练习和阶段考核。全程 16 个阶段共 163 章，另有独立毕业项目。05～16 目前提供规划，后续由课程管理员按阶段发布。

首次顺序为 [03.01～03.08](docs/roadmap/03.md) → [04.01～04.10](docs/roadmap/04.md) → [03.09 Mini IoC](docs/courses/03/09.md) → [05 大纲](docs/roadmap/05.md)。[本机实验与版本](docs/guide/experiments.md) · [类型与容器练习](docs/guide/types.md) · [从空目录建用户模块](docs/guide/workhub.md) · [第四阶段量表](docs/assessments/phase-04.md) · [第三阶段量表](docs/assessments/phase-03.md)

## 只在本机学习

[下载课程压缩包](https://github.com/Murmureeee/nest-course/archive/refs/heads/main.zip)后解压，使用 Node.js 24.12+ 或 26 LTS 与 pnpm 11.21.0。从仓库根目录运行 `pnpm install --frozen-lockfile` 和 `pnpm dev --open`。安装后可离线读课和练习，无需 AI、Git 或 GitHub。新版本解压到另一个目录，保留自己的练习与学习档案。

已学完 HTTP 的同学可从 [02.01](docs/courses/02/01.md) 继续，运行 `pnpm lab:node` 对照用户导出的内存与延迟。新实验需要更新本机副本。

## 可选 · 在线读课，在自己的私有仓库练习

只读教材、看图和搜索时，直接打开 **[murmureeee.github.io/nest-course](https://murmureeee.github.io/nest-course/)**，无需安装工具或登录。做实验时，在编辑器里打开自己的 `nest-course-study`，照着网页运行命令、写代码。每个人的练习和进度互相独立，无需 AI、Skills 或 GitHub Projects。

### 1. 创建学习仓库（只做一次）

准备自己的 GitHub 账号、[Git](https://git-scm.com/downloads) 2.38+、[GitHub CLI](https://cli.github.com/)（`gh`）、[Node.js](https://nodejs.org/) 24.12+ 和 pnpm 11.21.0。缺少 pnpm 时运行 `npm install -g pnpm@11.21.0`。

在存放项目的目录打开终端，下载课程并用**自己的 GitHub 账号**登录。提示是否允许 Git 使用该账号时选 Yes。`workflow` 权限用于把课程自带的 GitHub Actions 工作流推送到你的私有仓库。

```powershell
git clone --single-branch --branch main https://github.com/Murmureeee/nest-course.git
cd nest-course
gh auth login --hostname github.com --git-protocol https --web --scopes workflow
```

登录成功后，运行下面的命令。它会在你的 GitHub 账号下创建私有仓库，并在本机 `nest-course` 旁边创建 `nest-course-study`。无需 Fork 或手动建仓。

```powershell
pnpm student:init --cloud
```

### 2. 打开在线第一课，在自己的仓库动手

初始化完成后，切换到同级的个人仓库并安装依赖。

```powershell
cd ../nest-course-study
pnpm install --frozen-lockfile
```

**以后每天只需打开[在线课程](https://murmureeee.github.io/nest-course/)和自己的 `nest-course-study`。** 公共 `nest-course` 目录可以关掉，日常学习无需启动本地文档站。

1. 打开 [01.01 从前端走到服务端](https://murmureeee.github.io/nest-course/courses/01/01.html)，在个人仓库根目录按教材运行 `pnpm example`，用另一个终端发请求。
2. 网页不会自动记录进度。读完第一课后，在个人仓库运行 `pnpm learn 01.01 read`。下次用 `pnpm student:status` 查看建议继续的章节。
3. 练习代码提交后，用 `git push origin main` 推送到自己的私有仓库。进度和笔记默认保存在本机 `learning/`，需要换电脑时再看[跨设备同步](docs/guide/study.md)。

想离线阅读或在课末点击「标记已读」时，运行 `pnpm dev --open` 启动本地文档站。按 `Ctrl+C` 关闭。

### 3. 有新课时更新

新课合入公共 `main` 后，GitHub Actions 会运行课程检查、HTTP、Node.js、类型与 Nest 实验，通过后自动发布到 GitHub Pages。**教材更新只需刷新网页。**

**有新的示例、练习、测试或依赖时**，在 `nest-course-study` 的 `main` 分支运行 `git status --short`。如果列出了文件，先提交自己的改动。确认工作区干净后再更新。

```powershell
pnpm student:update
pnpm install --frozen-lockfile
```

`pnpm student:update` 会从公共仓库获取新课并合入本地分支。更新成功后，可用 `git push origin main` 把新版推到自己的私有仓库。遇到练习文件冲突时，按[更新说明](docs/guide/study.md#获取官方新课)核对差异，保留自己的代码。

## 先做一次请求

在个人仓库根目录打开两个终端。第一个运行 `pnpm example`，第二个执行下面的两次请求。

```powershell
curl.exe -i http://127.0.0.1:3100/api/v1/users/1
curl.exe -i http://127.0.0.1:3100/api/v1/users/99
```

观察 200 与 404 的状态、正文和请求 ID。Ctrl+C 关闭自己启动的服务。想先验证完整示例可以运行 `pnpm lab`，它不占用固定端口。

## 学习入口

- [第一课](docs/courses/01/01.md) · [新手安排](docs/guide/index.md) · [写不出第一行时补哪一步](docs/guide/index.md#bridge) · [按场景复习与准备面试](docs/guide/review.md) · [第一阶段全部章节](docs/roadmap/01.md)
- [第二阶段全部章节](docs/roadmap/02.md) · [实验与练习](docs/guide/node.md) · [日报归档](exercises/phase-02/README.md) · [第二阶段考核](docs/assessments/phase-02.md)
- [全程路线](docs/roadmap/index.md) · [课程规格](docs/specs/index.md) · [任务模板](tickets/README.md) · [课程勘误与建议](https://github.com/Murmureeee/nest-course/issues)
- [工单独立练习](exercises/phase-01/README.md) · [阶段考核](docs/assessments/phase-01.md) · [术语和排错](docs/guide/handbook.md)
- [个人记录说明](learning/README.md) · [可选同步与看板](docs/guide/study.md) · [管理员与可选导师协作约定](AGENTS.md)

| 命令 | 验收对象 |
| --- | --- |
| `pnpm student:doctor` | 检查本机环境、学习档案和任务模板 |
| `pnpm learn` | 查看当前进度与下一课，不上传个人笔记 |
| `pnpm student:status` / `pnpm student:tasks` | 本机学习摘要、四期任务与直接前置 |
| `pnpm practice 01-detail` | 独立练习的第一道题，初始 501 是有意留下的练习起点 |
| `pnpm practice` | 第一阶段三组独立练习，完成后应全部通过 |
| `pnpm assess` | 01.12 标题搜索专项。其余项目按量表自行评分 |
| `pnpm lab:node 16 8` | 同一份 16 MiB 合成数据，目标每秒 8 MiB，比较整读、流式、取消。末尾可加 archive 测自己的服务 |
| `pnpm practice:node` | 第二阶段批处理、下载与中断，共八项，初始「待实现」和 501 符合预期 |
| `pnpm assess:node` | 第二阶段下载名额扩展，三项。个人自评与课程自检各自独立 |
| `pnpm lab:ts`、`pnpm lab:nest` | 元数据与真实注入，书目请求与 OpenAPI 对照 |
| `pnpm sandbox 03.01` | 拷贝当前课的可修改示范，不覆盖旧目录 |
| `pnpm practice:ts -t "P3[1-8]"` | 03.08 小结，八题。04 后再去掉筛选，加入容器五项 |
| `pnpm practice:nest`、`pnpm assess:nest` | 独立用户应用十项与两项扩展，未创建时提示待实现 |
| `pnpm assess:ts` | 回到 03.09 后独立完成两项容器变式 |
| `pnpm test` | 教学示例、学习记录、教材目录一致性 |
| `pnpm check` | 类型、Oxlint、格式、测试、文档构建、真实浏览器和临时进度测试 |
| `pnpm docs:preview` | 构建后预览静态文档，写进度请使用开发站 |

浏览器检查使用本机 Chrome 或 Edge，可用 CHROME_PATH 指定可执行文件。截图与验证摘要在 .artifacts/。教学 API 和开发服务器只在本机监听。无需 Docker 即可完成前四个阶段。

## 分工

管理员在公共 main 发布经审查的教材和验收规则。公共 study 仅保留历史，reference 与 ref/phase-01 保存隔离的参考解。个人练习直接写入自己的副本。笔记与证据放在 learning/。需要换设备、用私有 Issues 或看板时，按[可选配置](docs/guide/study.md)开启。需要答疑时再主动请求导师。

WorkHub 与毕业 CLI 由学习者自己初始化。已确定的 API 契约和工程决策分别见 [HTTP 约定](docs/specs/api.md) 与 [工程规范](docs/specs/engineering.md)。
