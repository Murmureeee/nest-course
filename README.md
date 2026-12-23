# NestJS 工程课

从前端经验出发，用真实 HTTP 请求理解后端，再逐步建设 WorkHub 和仅生成 NestJS 后端的项目脚手架。中文教材与可运行实验放在同一个 pnpm Workspace。

**本期已开放**　阶段 01 共 12 课、用户目录实验、工单练习与阶段考核。另有 16 个阶段合计 163 个章节的大纲及独立毕业项目。02～16 目前提供规划，后续按阶段建设。

## 先做一次请求

准备 Node.js 24.12+ 或 26 LTS、pnpm 11.21.0。从仓库根目录运行以下命令。安装会在本地 Git 仓库设置暂存文件与提交信息检查。

```powershell
pnpm install --frozen-lockfile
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
- [全程路线](docs/roadmap/index.md) · [课程规格](docs/specs/index.md) · [首期任务](tickets/README.md) · [GitHub Issues](https://github.com/Murmureeee/nest-course/issues)
- [工单独立练习](exercises/phase-01/README.md) · [阶段考核](docs/assessments/phase-01.md) · [术语和排错](docs/guide/handbook.md)
- [个人记录说明](learning/README.md) · [导师协作约定](AGENTS.md)

| 命令 | 验收对象 |
| --- | --- |
| `pnpm learn` | 查看当前进度与下一课，不上传个人笔记 |
| `pnpm practice 01-detail` | 独立练习的第一道题，初始 501 是有意留下的练习起点 |
| `pnpm practice` | 三组独立练习，完成后应全部通过 |
| `pnpm test` | 教学示例、学习记录、教材目录一致性 |
| `pnpm check` | 类型、Oxlint、格式、测试、文档构建、真实浏览器和临时进度测试 |
| `pnpm docs:preview` | 构建后预览静态文档，写进度请使用开发站 |

浏览器检查使用本机 Chrome 或 Edge，可用 CHROME_PATH 指定可执行文件。截图与验证摘要在 .artifacts/。站点和教学 API 都只在本机监听。无需 Docker 即可完成第一阶段。

## 分工

main 为课程基线，study 供学习者编码，reference 与 ref/phase-01 保存隔离的参考解。完成练习后用 `git diff reference -- exercises/phase-01/starter` 对照本地实现。个人学习笔记与临时练习放在 learning/。不在该目录保存业务所需的源文件。

WorkHub 与毕业 CLI 由学习者自己初始化。已确定的 API 契约和工程决策分别见 [HTTP 约定](docs/specs/api.md) 与 [工程规范](docs/specs/engineering.md)。
