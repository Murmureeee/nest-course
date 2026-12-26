---
prev: false
next:
  text: 进阶 06.01 P95 与延迟分布
  link: /extensions/performance/01
---

# 进阶 06　性能调优与可观测性

一个人刷新列表很快。八个人一起看，最慢的几次却要多等好一会儿。有人去看 SQL，有人想调大连接池。

你负责排查。先想一想，如果真是大家都在等连接，应该在哪儿看出时间花在了等待上？如果把占用连接的时间缩短，现象还会这么明显吗？

## 这次要做的事

- [06.01 P95 与延迟分布](./performance/01.md)　同样的平均数，找出藏在最后几次里的慢请求。
- [06.02 k6 与并发压测](./performance/02.md)　让八个虚拟用户一起看列表，先确认都拿到了正确的工单。
- [06.03 SQL 查询与连接池调优](./performance/03.md)　看查询计划、换连接上限，再去掉人为等待做一次对照。
- [06.04 OpenTelemetry 与链路追踪](./performance/04.md)　跟着同一个请求编号，分别量排队时间和使用连接的时间。
- [06.05 Prometheus 与 Grafana 监控](./performance/05.md)　自己写计数器，用指标接口、采集结果和面板交叉核对。

## 开始前

接着 [WorkHub 05](../roadmap/05.md)。这里用专门的 `bench` 团队、5,000 张固定工单和临时端口。实验故意让每次查询多占用一会儿连接，方便看清排队。不要把测试指向真实服务或其他人的项目。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/performance` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:performance` 编译练习，`node dist/practice/performance/文件名.js` 运行结果。`src/performance` 是核对用的成品，可以先合上。

第一课只需要 Node.js。从第二课开始，使用 Docker Desktop 里的选修 PostgreSQL 和 k6。课程的容器通过 `host.docker.internal` 访问本机。第五课才启动两个监控服务。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
