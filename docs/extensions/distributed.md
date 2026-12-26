---
prev: false
next: false
---

# 微服务与分布式系统 · 工单领到了，消息去哪了？

**工单已经在 Lin 名下。通知服务却说，压根没见过这个任务。**

回到 [05.07](../nest/05/07.md) 的 `claim`。第一步，让数据库把工单改成处理中。第二步，通知队列。把手指停在这两句之间。

如果这时候电脑断电了，队列里有任务可以重试吗？

## 第一步　让队列先休息一会儿

本课用 05 的领取条件、租户守卫和事务，在两个独立 Node 进程之间用 RabbitMQ 送消息。你只需要认识三个人。发布者负责投递，RabbitMQ 负责保管和转交，消费者拿到消息后写一条站内通知。

启动 Docker，在[装好依赖](../guide/index.md)的课程仓库根目录执行。先只开[选修练习库](../roadmap/extensions.md#lab)，**别急着开消息队列**。

```powershell
pnpm advanced:build
Set-Location examples/advanced
pnpm run db:up
pnpm run distributed --pause
```

记住屏幕上那串事件编号。脚本申请一张新工单，让 Lin 真实请求领取接口，然后查库，停在发布进程启动之前。你会看到下面三项。

| 工单状态 | 发布者是否记下发送成功 | 已存的通知数 |
| --- | --- | --- |
| `in_progress` | `sent: false` | `notices: 0` |

程序已经退出。假如消息只保存在刚才的内存里，重新启动就找不到了。咱们给它找个能留下来的地方。

## 第二步　把想说的话先写进数据库

邮箱里有个「发件箱」，你点了发送，网络还没连上，邮件可以先躺在里面。我们的 `outbox` 表也干这件事。每次成功领取，给这件事生成一个 `event_id`。先把它和工单的变化放在**同一个数据库事务**里。

<<< @/../examples/advanced/src/distributed/claim.ts

跟 [03.09](../nest/03/09.md) 对照，`updateMany` 成功、`INSERT` 失败，两句一起回滚。重复领取时，第一句影响 0 行，就走不到第二句。等事务提交后，哪怕发布者还没启动，下一次也能找到 `sent_at` 为空的行。

::: details 看两张表 · outbox 是待投递的事件，notifications 是接收方最终保存的通知

<<< @/../examples/advanced/outbox.sql
:::

现在留在 `examples/advanced`，把 RabbitMQ 拉起来。它使用本机 `55672` 端口。

```powershell
pnpm run queue:up
pnpm run distributed --resume
```

顺着刚才的编号看，先出现「已确认并写回」，再出现「新建通知」。最终 `sent: true`，`notices: 1`。

如果提示没有待发事件，通常是已经补发过了。再次执行 `--pause` 产生新事件，再执行 `--resume`。脚本会处理这个练习库里 Acme 当前积压的所有待发事件。

## 第三步　谁向谁确认？

```mermaid 前半程担心消息没发出去，后半程担心通知还没存好。两次确认各管一段。
sequenceDiagram
  participant O as 发件箱
  participant P as 发布者
  participant R as RabbitMQ
  participant C as 消费者
  P->>O: 读取待发事件
  P->>R: 投递原事件编号
  R-->>P: 发布确认
  P->>O: 写回发送时间
  C->>R: 取一条消息
  R-->>C: 交付事件
  C->>C: 插入通知并提交
  C->>R: 确认消费
```

把发送和接收放进两个文件后，有两处地方都提到了「确认」。这两个动作千万别弄反。

| 文件 | 谁在说话 | 说明了什么 |
| --- | --- | --- |
| `publish.ts` | RabbitMQ 对发布者 | 消息得到了代理确认。这里还检查了有没有被退回 |
| `consume.ts` | 消费者对 RabbitMQ | 我这边已经把通知事务提交，可以移走这条消息了 |

::: details 先找到 waitForConfirms，再找写回 sent_at 的位置

<<< @/../examples/advanced/src/distributed/publish.ts
:::

::: details 找到 channel.ack，看看它等的是哪一个数据库操作

<<< @/../examples/advanced/src/distributed/consume.ts
:::

两端用的是同一个持久队列。消息体只放事件、租户、工单和操作者的编号。消费进程自己校验结构、核对订阅公司和消息编号，再开启带租户范围的事务。它拿不到上一次 HTTP 请求的上下文。

## 踩坑体验　送到了，发布者却来不及写回

刚才把手指停在领取和入队之间，这次把它移到 `waitForConfirms` 成功之后、`UPDATE outbox` 之前。

```powershell
pnpm run distributed
```

脚本新领一张工单。第一次发布得到确认后，故意跳过写回，再让消费进程完成一次。随后重新启动发布和消费两个进程。现在找一找同一串编号出现了几次。

| 观察时机 | `sent` | `notices` |
| --- | --- | --- |
| 领取后还没发 | false | 0 |
| 接收方存好了，发布者没来得及记账 | false | 1 |
| 补发同一事件，输出「跳过重复事件」 | true | 1 |

为什么最后没有变成 2？`notifications.event_id` 是主键。第二次收到相同编号，数据库执行 `ON CONFLICT (event_id) DO NOTHING`。这就是本题的**幂等**。收到两次，最后仍然只有一条站内通知。

如果补发时重新生成了事件编号，数据库就会老老实实插入第二行。这也是为什么编号在领取事务里生成，跟着事件一路走到底。

::: details 对照验收脚本，看看独立进程如何启动和退出

<<< @/../examples/advanced/src/distributed/run.ts
:::

::: tip 这次验证到哪一步
两端是不同进程，RabbitMQ 和 PostgreSQL 都真实运行。为了省下一份数据库，两个服务用同一个练习库里的两张表，各自提交事务。练习用单个发布者、短时轮询、一个可信的本机队列。上线时还要考虑批量取数、多发布者协调、失败消息隔离和告警。发邮件这样的外部动作还得单独解决重复发送问题。
:::

## 动手小练

在这个目录执行 `docker compose stop rabbit`。再执行一次 `pnpm run distributed --pause`，检查工单是否能领到。用 `pnpm run queue:up` 恢复，再补发，能不能对上停机前的编号？

完成后用 `pnpm run down` 停止选修服务。想确认两个「确认」的边界，可以对照 [RabbitMQ 的确认机制](https://www.rabbitmq.com/docs/confirms)和 [事务发件箱模式](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)。

---

[回到五个选修专题](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
