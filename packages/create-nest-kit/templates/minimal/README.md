# tiny-service

需要 Node.js 24.12 以上和 pnpm 11。第一次可以复制 `.env.example` 为 `.env`，已有配置请保留。先查看下方选用模块的准备步骤。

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
