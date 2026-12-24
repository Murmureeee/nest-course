# NestJS 工程课

从前端经验出发，用真实 HTTP 请求理解后端，再逐步建设 WorkHub 和仅生成 NestJS 后端的项目脚手架。中文教材与可运行实验放在同一个 pnpm Workspace。

**本期已开放**　阶段 01 共 12 课、用户目录实验、工单练习与阶段考核。全程 16 个阶段共 163 章，另有独立毕业项目。02～16 目前提供规划，后续由课程管理员按阶段发布。

**第一次来，直接在本机学。** [下载 main 压缩包](https://github.com/Murmureeee/nest-course/archive/refs/heads/main.zip)并解压到自己的目录，或单独克隆 main。无需 AI、Skills、GitHub 账号或看板。每人一份目录，按[自学指南](docs/guide/index.md)读课、实验、看分级提示和自评。安装依赖后可以离线学习。已有练习请先备份，更新时保留原目录。

## 先做一次请求

准备 Node.js 24.12+ 或 26 LTS、pnpm 11.21.0。从仓库根目录运行以下命令。安装会在本地 Git 仓库设置暂存文件与提交信息检查。

```powershell
pnpm install --frozen-lockfile
pnpm student:doctor
pnpm dev
```

打开 [本机课程站](http://127.0.0.1:5173/)，如端口已占用以终端地址为准。用第二个终端运行 `pnpm example`，第三个终端执行下面的两次请求。

```powershell
curl.exe -i http://127.0.0.1:3100/api/v1/users/1
curl.exe -i http://127.0.0.1:3100/api/v1/users/99
```

观察 200 与 404 的状态、正文和请求 ID。Ctrl+C 关闭自己启动的服务。想先验证完整示例可以运行 `pnpm lab`，它不占用固定端口。

## 学习入口

- [第一课](docs/courses/01/01.md) · [一周安排](docs/guide/index.md) · [第一阶段全部章节](docs/roadmap/01.md)
- [全程路线](docs/roadmap/index.md) · [课程规格](docs/specs/index.md) · [任务模板](tickets/README.md) · [课程勘误与建议](https://github.com/Murmureeee/nest-course/issues)
- [工单独立练习](exercises/phase-01/README.md) · [阶段考核](docs/assessments/phase-01.md) · [术语和排错](docs/guide/handbook.md)
- [个人记录说明](learning/README.md) · [可选同步与看板](docs/guide/study.md) · [管理员与可选导师协作约定](AGENTS.md)

| 命令 | 验收对象 |
| --- | --- |
| `pnpm learn` | 查看当前进度与下一课，不上传个人笔记 |
| `pnpm student:status` / `pnpm student:tasks` | 本机学习摘要、首期任务与直接前置 |
| `pnpm practice 01-detail` | 独立练习的第一道题，初始 501 是有意留下的练习起点 |
| `pnpm practice` | 三组独立练习，完成后应全部通过 |
| `pnpm assess` | 01.12 标题搜索专项。其余项目按量表自行评分 |
| `pnpm test` | 教学示例、学习记录、教材目录一致性 |
| `pnpm check` | 类型、Oxlint、格式、测试、文档构建、真实浏览器和临时进度测试 |
| `pnpm docs:preview` | 构建后预览静态文档，写进度请使用开发站 |

浏览器检查使用本机 Chrome 或 Edge，可用 CHROME_PATH 指定可执行文件。截图与验证摘要在 .artifacts/。站点和教学 API 都只在本机监听。无需 Docker 即可完成第一阶段。

## 分工

管理员在公共 main 发布经审查的教材和验收规则。公共 study 仅保留历史，reference 与 ref/phase-01 保存隔离的参考解。个人练习直接写入自己的副本。笔记与证据放在 learning/。需要换设备、用私有 Issues 或看板时，按[可选配置](docs/guide/study.md)开启。需要答疑时再主动请求导师。

WorkHub 与毕业 CLI 由学习者自己初始化。已确定的 API 契约和工程决策分别见 [HTTP 约定](docs/specs/api.md) 与 [工程规范](docs/specs/engineering.md)。
