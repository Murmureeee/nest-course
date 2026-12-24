# 运行时与下载

运行 pnpm test tests/node.test.ts tests/export.test.ts。确认原生 ESM 与回调分别执行、未处理拒绝仅在预期子进程出现，TLS 只用本机，心跳与堆快照样本来自合成数据，正常退出和超时退出可区分。

运行 pnpm lab:node 16 8。两个服务子进程应向同一限速客户端完整传输 16777216 字节，pipeline 有 drain。第三次首块中断应关闭源。另用 8 和 48 MiB、每秒 16 MiB 分别复测。不要断言固定 RSS 或毫秒排名。个人服务的 archive 参数待学习者写完再通过，不能让课程自检依赖它。
