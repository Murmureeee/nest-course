# bookmarks

这是通过本地安装的 `create-nest-kit bookmarks` 生成的 Minimal 项目。新增业务在 `src/bookmarks.controller.ts`，由 `src/app.ts` 注册。它只保存在当前进程的内存中，重启后请重新添加。

服务启动后可以用 PowerShell 验收。

```powershell
$base = 'http://127.0.0.1:3000'
$entry = Invoke-RestMethod "$base/bookmarks" -Method Post -ContentType 'application/json' -Body '{"title":" Nest ","url":"https://nestjs.com/"}'
Invoke-RestMethod "$base/bookmarks/$($entry.id)"
```

应读回标题 `Nest` 和原来的网址。空标题、非 HTTP 或 HTTPS 的地址应返回 400。给 `GET /bookmarks/:id` 一个格式错误的编号，如 `bad-id`，会收到 400。传入格式正确却从未在本次运行期间保存的 UUID 会收到 404。用响应头 `X-Request-Id` 可以找到对应的请求日志。自动用例见 `tests/bookmarks.test.mjs`。

## 安装和运行

需要 Node.js 24.12 以上和 pnpm 11。第一次可以复制 `.env.example` 为 `.env`，已有配置请保留。本例无需数据库。

```powershell
pnpm install
pnpm typecheck
pnpm test
pnpm run build
pnpm start
```

默认访问 `http://127.0.0.1:3000/health`，应该看到 `{"status":"ok"}`。向 `POST /echo` 发送 JSON `{"text":" hi "}`，预期返回 `{"text":"hi"}`。纯空格应得到 400 和请求编号。

服务入口在 `src/main.ts`，路由在 `src/app.ts`，配置的模块在 `src/features.ts`。修改后重新构建再启动。运行 `pnpm lint` 检查源码，`pnpm format` 统一排版。

安装中断时进入当前项目重新执行 `pnpm install`，不要重新生成同名目录。不要提交 `.env`。
