---
prev: false
next: false
---

# Mini IoC 与循环依赖

生成日报时，邮件和归档都需要一只时钟。创建这两个服务的代码只声明自己要什么，具体用哪只时钟、何时创建它，交给容器决定。这是控制反转（IoC）的一种做法。

在[安装好依赖的课程仓库](../guide/index.md)根目录做这组实验。看懂 `Map` 的 `get`、`set` 和函数参数就能开始。这里的容器只支持同步工厂和字符串 Token，用来验证推理，Nest 本身还要处理模块可见性和不同作用域。

## 走两条路径

```mermaid 邮件和归档都要读时间。两条依赖路径指向同一个时钟。
graph TD
  R[报表] --> M[邮件]
  R --> A[归档]
  M --> T[时钟]
  A --> T
```

在课程仓库根目录执行 `node examples/types/tree.ts`。你会看到两次「返回 时钟」。这份程序只遍历依赖图，能说明有两次需求。要知道时钟实际创建了几次，还得观察工厂。

**踩坑实验**　改用 `node examples/types/tree.ts cycle`。现在时钟也依赖报表，沿邮件这条路会看到「报表 → 邮件 → 时钟 → 报表」。开头的报表还在等结果，又被请求了一次，于是出现了循环。

如果用一张「曾经访问过」的表判断循环，正常的共享时钟也会被误判。判断时要看当前路径上谁还在等。

## 区分等待中的依赖和已创建的实例

先画两张空表，左边记下当前还没创建完的对象，右边记已经得到的对象。右边能查到就直接返回。左边如果已经有了这个名字，说明沿着还没完成的路径又绕了回来。

第一次取报表，先取邮件，接着取时钟。时钟创建好以后，哪一张表还应该留下「时钟」？现在归档也来取它，需要再创建一次吗？

```ts
  function resolve(key: string): object {
    const instance = instances.get(key)
    if (instance) return instance
    const build = providers.get(key)
    if (!build) throw new Error(`缺少依赖 ${key}`)
    if (waiting.has(key)) throw new Error(`循环依赖 ${[...waiting, key].join(' → ')}`)
    waiting.add(key)
    try {
      const value = build(resolve)
      instances.set(key, value)
      return value
    } finally {
      waiting.delete(key)
    }
  }
```

`build(resolve)` 是关键的一行。容器把自己的查找方法传给了工厂，所以邮件的工厂里才能继续 `get('时钟')`。工厂返回了，才会把结果放进 `instances`。

再画一个容器，它也登记同一组工厂。先写下两个容器一共会创建几只时钟，再执行 `node examples/types/container.ts`。

::: details 顺着登记表核对调用次序

<<< ../../examples/types/container.ts
:::

- `waiting` 只记录当前还没返回的工厂。退出时由 `finally` 清理，即使构建失败也能收尾。
- `instances` 只保存成功创建的对象。邮件先取得时钟，归档再取时直接复用。同一容器中只创建一次。
- 新容器有自己的缓存。它再取时钟，两个容器的总创建次数就变成两次。

## 两个容易写错的地方

只在 `examples/types/container.ts` 里做下面的短实验。如果已经有自己的改动，先在旁边复制一份，用副本运行。**每次只改一处，观察后恢复，再试下一处。**

**一、把 `instances` 那行移到 `container` 函数外面。** 再次执行 `node examples/types/container.ts`。哪个断言会最先发现问题？

::: details 查查表属于谁
两个容器共用一张缓存表。第二个容器根本不用运行时钟工厂，就拿到了第一个容器的时钟。`assert.notEqual` 原本期待不同引用，现在报错。把缓存表放回函数内部，重新运行。
:::

**二、让工厂第一次抛错。** 文件末尾的 `flaky` 登记了一只头一次会抛出「时钟暂未就绪」的时钟。程序取了三次。先猜，工厂会执行几次？

第一次失败没有写入缓存。第二次重新创建成功，第三次复用，所以总共两次。现在临时注释 `finally` 里的 `waiting.delete(key)`，再跑一遍。

::: details 明明没有环，怎么报了循环依赖？
报错路径是 `时钟 → 时钟`。第一次创建抛出异常，后面的缓存写入没有执行。若连 `waiting` 都不清，下一次请求会误以为上次还没退出。恢复清理语句，重跑，确认最后一行的工厂调用次数回到 2。
:::

如果明天要实现异步工厂，你会怎么区分「同一次创建又绕回自己」和「另一位调用者也来等这只时钟」？这两者都可能发生在对象尚未创建好时，也正是这个同步模型的边界。

[回到 01.05 跨模块协作](../nest/01/05.md) · [回到 02.01 构造函数注入](../nest/02/01.md) · [回到 02.03 作用域](../nest/02/03.md) · [查看概念专题](./index.md#design)
