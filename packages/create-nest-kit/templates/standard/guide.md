## PostgreSQL 和笔记接口

请准备一个专用的空 PostgreSQL 库，复制 `.env.example` 为 `.env`，按实际账号、密码、端口和库名修改 `DATABASE_URL`。密码中的 URL 保留字符需编码。

执行 `pnpm install` 后先运行 `pnpm db:migrate`，再按上面的顺序检查并启动。`pnpm typecheck` 和 `pnpm run build` 都会先生成 Prisma Client。`POST /notes` 发送 `{"text":"第一条笔记"}`，取出返回的 `id`，重启后 `GET /notes/<id>` 仍能读到它。示例没有登录限制，只用于本机起步。
