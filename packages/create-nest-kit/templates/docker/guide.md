## Docker 镜像

先在项目根目录运行 `pnpm install` 生成锁文件，再执行 `docker build -t tiny-service .`。

复制 `.env.example` 为 `.env.container`，把外部依赖的地址改成容器可访问的主机名。Docker Desktop 可以用 `host.docker.internal` 访问宿主机，宿主机上的 `127.0.0.1` 在容器里指向容器自己。必要的迁移在启动前执行。

```powershell
docker run --rm --env-file .env.container -e HOST=0.0.0.0 -e PORT=3000 -p 127.0.0.1:3000:3000 tiny-service
```
