---
prev: false
next:
  text: 进阶 03.01 单体应用什么时候需要拆分
  link: /extensions/distributed/01
---

# 进阶 03　微服务与分布式系统

**Lin 已经领到了工单。通知那边却说「我这儿根本没收到呀」。**

还记得[主线 05.07](../nest/05/07.md) 的两个动作吗？先把工单改成处理中，再往队列里放一条消息。

把手指停在这两句之间。假如就在这个时候断电了，队列里有东西可以重试吗？

## 这几课，咱们怎么学？

- [03.01 单体应用什么时候需要拆分](./distributed/01.md)　先算算，把发通知挪到另一个进程，值不值得。
- [03.02 服务间通信](./distributed/02.md)　通知明明发出去了，为什么这边还在报超时？
- [03.03 RabbitMQ 消息队列](./distributed/03.md)　同一条消息取了两次，看看谁在等谁确认。
- [03.04 事务发件箱 Outbox](./distributed/04.md)　试试把队列停掉。明天再来，能找回今天的通知吗？
- [03.05 消息重试与幂等消费](./distributed/05.md)　故意少写一笔，让同一条消息再来一次。

## 开始前

从 [WorkHub 05 的领取流程](../roadmap/05.md) 出发。用课程仓库里的选修工程练习，保留主线的 BullMQ。这里单独用 RabbitMQ，观察发布和消费两次确认。

在[装好依赖](../guide/index.md)的仓库根目录执行。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

前两课只用 Node.js。第三课再启动 Docker Desktop，用专用的 PostgreSQL 和 RabbitMQ。最后拿着一个事件编号查到底，工单领一次，哪怕消息被送来两遍，站内通知也只留一份。

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
