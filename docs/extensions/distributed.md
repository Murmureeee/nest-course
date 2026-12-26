---
prev: false
next:
  text: 进阶 03.01 模块边界与服务拆分
  link: /extensions/distributed/01
---

# 进阶 03　跨服务通知与可靠投递

还记得[暂停 BullMQ](../nest/05/07.md) 那次吗？工单已经领了，等 Worker 回来，它就接着办通知。

这次把时钟往前拨一点。工单刚存好，程序在 `queue.add` 之前退出。队列里还有东西能重试吗？

## 这次要做的事

- [03.01 模块边界与服务拆分](./distributed/01.md)　让同一份代码开两家收件箱，看看消息放在哪里。
- [03.02 HTTP 服务调用与超时](./distributed/02.md)　写一个能区分 400 和没有等到答复的调用方。
- [03.03 RabbitMQ 投递与确认](./distributed/03.md)　只发布一次，把同一条消息取两次。
- [03.04 Outbox 与事务写入](./distributed/04.md)　即使 RabbitMQ 没开，也能从数据库里找回待发通知。
- [03.05 消息重试与幂等消费](./distributed/05.md)　故意在两处中断，最后只留下一条站内通知。

## 开始前

从 [WorkHub 05 的领取流程](../roadmap/05.md) 出发。主线的 BullMQ 保持原样。这里另外选用 RabbitMQ，亲手控制发布端和接收端的两次确认。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/distributed` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:distributed` 编译练习，`node dist/practice/distributed/文件名.js` 运行结果。`src/distributed` 是核对用的成品，可以先合上。

前两课只用 Node.js，两个接收程序会占用本机 `58621`、`58622`。第三课再打开 Docker Desktop，用选修专用的 PostgreSQL 和 RabbitMQ。最后两课一起做，请记好练习返回的事件编号。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
