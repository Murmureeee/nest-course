# create-nest-kit

给新服务准备一个独立的 NestJS + Fastify 工程。需要 Node.js 24.12 以上、pnpm 11。生成阶段只写文件，工具本身不安装依赖，不创建数据库。

## 只拿到了安装包

在一个新目录里放入 `create-nest-kit-1.0.0.tgz`，运行下面的命令。已有专用工具目录时可以跳过 `pnpm init`。

```powershell
pnpm init
pnpm add ./create-nest-kit-1.0.0.tgz
pnpm exec create-nest-kit bookmarks
Set-Location bookmarks
pnpm install
pnpm typecheck
pnpm test
pnpm run build
pnpm start
```

打开 `http://127.0.0.1:3000/health`。收到 `{"status":"ok"}` 就能继续在 `src/app.ts` 写业务。端口冲突时复制 `.env.example` 为 `.env`，修改 `PORT` 后再启动。

## 怎么选择

在安装 CLI 的目录执行 `pnpm exec create-nest-kit` 进入问答，或者直接传参数。名字用小写字母开头，可以接小写字母、数字和短横线，至多 63 个字符，不能用系统保留名。上层文件夹允许空格。项目会生成在当前目录下，同名目录和文件一律保留。

| 选择 | 生成结果 |
| --- | --- |
| `--preset minimal` | 默认，健康检查、输入校验、请求日志和 Vitest |
| `--preset standard` | 再加 PostgreSQL、Prisma 迁移及笔记接口 |
| `--openapi` | 文档网页和 OpenAPI JSON |
| `--redis` | Redis 连接和连通性检查 |
| `--redis --bullmq` | 队列、消费者和进度接口 |
| `--docker` | 应用镜像构建文件，数据库等外部服务自行准备 |
| `--plan` | 仅显示计划，目录不变 |

```powershell
pnpm exec create-nest-kit notes --preset standard --openapi --redis --bullmq --docker --plan
```

核对计划后去掉 `--plan`。生成完成后按**新项目**的 README 配置依赖再运行。示例接口只供本机，部署前自行补齐业务鉴权。BullMQ 缺少 Redis 时补上 `--redis`。安装中断后在生成的工程里重跑 `pnpm install` 即可。成功退出码是 0，主动取消是 130，输入错误和目录冲突是 1。

## 从源码打包和验收

在本包源码目录运行 `pnpm run build` 和 `pnpm test`，用 `pnpm pack` 生成本地安装包。执行 `pnpm run verify --minimal-only` 可在临时目录验证默认工程。

完整验收使用本机专用的 `55406`、`56306` 端口，会写入测试笔记和一条队列任务。请先确认端口空闲。

```powershell
docker compose -p kit-practice -f verify/compose.yaml up -d --wait
pnpm run verify --all
docker compose -p kit-practice -f verify/compose.yaml down
```

脚本会打印新建的临时目录，保留生成结果供对照。`--all` 验收三种工程的安装、类型、测试、构建、Lint 和真实 HTTP。镜像构建需另按生成的说明执行。
