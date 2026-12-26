---
prev: false
next: false
---

# NestJS 高级特性 · 给通知加一个新渠道

**给 Bo 一份领取通知的副本。能不能让他自己加渠道，完全不碰分发代码？**

[05.07 的 Worker](../nest/05/07.md) 每取到一个任务，就打印一行日志。Bo 正在写自动化测试，他总不能每次都盯着终端，数一数今天出现过几次 `T-42` 吧？

他只需要一只「收件箱」。程序运行时，收到什么就往数组里放什么，最后检查数组的长度。

## 第一步　先看看 Bo 想要的结果

从阶段 05 的 `ClaimNotices.enqueue` 借来消息类型。我们只研究 Worker **拿到消息之后**的那几行。练习入口直接递过来一份测试消息，电脑不用启动数据库和队列。

在[装好依赖](../guide/index.md)的课程仓库根目录，新开一个终端。

```powershell
pnpm advanced:build
Set-Location examples/advanced
pnpm run nest
pnpm run nest --print-only
```

两次都有 `print 收到 T-42`。留意第二行，第一次是 `local 收到 1 条`，第二次是 `local 收到 0 条`。

奇怪了，第二次明明没有把 `Local` 这个类删掉，为什么它就收不到了？

## 第二步　把「装了什么」和「这次用谁」分开

打开 `src/nest/handlers.ts`，先看 `Print` 和 `Local`。

<<< @/../examples/advanced/src/nest/handlers.ts

`@Channel('local')` 给这个类做了一个记号。**光做记号，Nest 还不会创建它。** 回忆 [02.01 的 Provider](../nest/02/01.md)，它得先进入某个模块的 `providers`。

再看 `src/nest/run.ts` 最上面的两个数组。

- `handlers` 是交给 Nest 创建的类。正常运行时，`Print` 和 `Local` 都在里面。
- `enabled` 是这一次打算用的渠道名。传入 `--print-only` 时，里面只剩 `'print'`。

::: details 看一眼两个数组如何传给模块，以及那条 T-42 从哪来

<<< @/../examples/advanced/src/nest/run.ts
:::

## 第三步　请 Nest 帮忙点名

以前在 [02.02](../nest/02/02.md) 用动态模块传配置。这次同样用 `register`，再导入 Nest 的 `DiscoveryModule`。它提供的 `DiscoveryService` 可以查到容器中已经登记的 Provider。

打开 `src/nest/channels.ts`，先从底下的 `register` 往上读。等到 `onModuleInit` 执行时，渠道实例已经准备好了。用 `Channel.KEY` 找到做过记号的那些，再把名字和实例放进一张 `Map`。

<<< @/../examples/advanced/src/nest/channels.ts

读到 `send` 时，遮住上面的几行，试着找一找哪一句知道「本地渠道要往数组里写数据」。找不到就对了。分发器只按名字找到实例，调用它的 `send`。这就是以后能单独加渠道的原因。

## 踩坑体验　两个类都说自己叫 local

如果只写一个 `Map.set`，后放进去的实例会把前一个覆盖掉。等到发通知才发现谁都没收到，排查起来就麻烦了。

```powershell
pnpm run nest --duplicate
```

看到 `渠道 local 重复：Local / AnotherLocal` 和退出码 1，先别去查队列。再看 `handlers.ts` 末尾，`AnotherLocal` 也挂了同一个名字。这个开关故意把两个类都交给模块注册。去掉它，再运行 `pnpm run nest`，收件箱就回到 1 条了。

## 动手小练

把 `AnotherLocal` 的名字改成 `backup`。在 `run.ts` 的普通分支给 `handlers` 加上这个类，再把 `backup` 放进 `enabled`。仿照检查 `Local` 的那一行，读一读 `app.get(AnotherLocal).received.length`。执行 `pnpm run build`、`pnpm run nest`，两个收件箱应当各有一条。**全过程不用编辑 `Dispatch`。**

回到真实 Worker，可以把收到的 `job.data` 交给 `Dispatch.send`。这里用的都是单例，渠道按顺序执行。假如第二个渠道发送失败，整个任务重试时，第一个渠道可能再发一次。下一步可以单独研究[怎么识别重复投递](./distributed.md)。

延伸阅读见 [Nest 官方的 DiscoveryService 用法](https://docs.nestjs.com/fundamentals/discovery-service)。

---

[回到五个选修专题](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
