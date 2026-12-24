# 03.12 工厂与依赖注入

**测查询怎样避开真实日志？**

查询用户要记日志。每次测查询都开文件，遇到失败就得先排除路径和权限。让调用者把记录函数传进来，查询就可以照常工作。这种**由外部提供所需对象或函数**的做法叫依赖注入。

<span id="从传函数到制造查询函数"></span>

## 只换记录去向

`log: (line: string) => void` 表示调用者提供一个接收字符串的函数，查询不使用它的返回值。把以下内容保存到 `learning/say.ts`。先猜控制台能看见几次「读到 1」。

```ts [learning/say.ts]
function lookup(log: (line: string) => void) {
  log('读到 1')
  return 'Lin'
}
const lines: string[] = []
console.log(lookup(console.log))
console.log(lookup(line => lines.push(line)))
console.log(lines.length)
```

执行 `node learning/say.ts`。第一次传入 `console.log`，消息直接打印。第二次传入 `line => lines.push(line)`，消息进入数组。两次查到的姓名都是 Lin。只把第一次也改成收集，重跑，哪些行会留下？

::: details 把返回值和副作用分开数
两行 Lin 和最后的 2。`return` 决定了查询结果，传进来的 `log` 决定了消息出现在哪里。
:::

<span id="实验-·-同一个脚本-换两种存储"></span>

## 让同一个查询函数多次使用这份配置

在 `examples/types/factory.ts` 中，`directory` 接收存储和日志，交回一个这样的函数。**工厂**就是负责创建它的外层函数。

```ts
function directory(store: Store, log: (line: string) => void) {
  return (id: string) => {
    const name = store.read(id)
    log(name === undefined ? 'miss' : 'hit')
    return name ?? '无记录'
  }
}
```

调用 `directory` 时还没查任何人。得到的 `lookup` 仍记得当初传入的 `store` 和 `log`，调用 `lookup('1')` 时才读取。查询只要求 `Store` 有一个 `read` 方法。具体选择数组还是索引由外层决定，这就是这里的依赖倒置。

::: details 动手 · 在副本中修改 factory.ts
只在[示范副本](../../guide/types.md)中改动。改完重跑后两行。

```powershell
pnpm sandbox v3:03.12
pnpm exec tsc -p learning/ts-03.12
node learning/ts-03.12/factory.ts
```

<<< ../../../examples/types/factory.ts
:::

先忽略 registry，直接看 `directory(selected, …)`。第一次用 LIST 的 find，第二次用 INDEX 的 get。`rows.map` 先把每行变为 `[编号, 姓名]`，Map 据此建索引。两种把具体存储接到同一接口的对象叫适配器。最后再看 registry，STORE 是两次组装时都认识的同一个 symbol。在一个普通调用里可以直接传对象，只有把创建交给看不见调用现场的框架时，才需要另约查找依据。

两行都应是 Lin、无记录、`[hit, miss]`。现在只把一条记录加进原数组，已经建好的索引会自动更新吗？

<span id="排错-·-工厂究竟执行了几次"></span>

```mermaid 创建查询时传入读取方式和日志去向，使用查询时只传编号。
graph TD
  A[存储 store] --> C[工厂 directory]
  B[记录函数 log] --> C
  C -->|返回| D[查询函数 lookup]
  E[编号] --> D
  D --> F[姓名或无记录]
```

## 推翻「换什么都一样」

在建立 indexed **之后**追加 `rows.push({ id: '99', name: 'Bo' })`。先重跑看哪一个找不到。Map 在建表时复制了编号到姓名的对应关系，此后不会自动同步。自己补一行让新值也进入索引，复测两行再次相同。再把 log 回调换成 console.log，单独观察 lines 是否还被写入。一个只关心读取的接口无法自动保证更新语义，换适配器时要连同一致性条件一起验证。

在 directory 开头和内层函数开头各加一句临时打印。两次组装、每次查两个编号，应分别出现 2 和 4 次。如果每次查询都重建了存储，回到 [01.10](../01/10.md) 核对实例的创建位置。

如果只关心编号有没有出现过，可以用 `Set`。它保存不重复的值，`add` 登记一个值，`has` 检查是否已登记。在副本 directory 的 return 之前声明 `const seen = new Set<string>()`，在内层查询开始时依次加 `console.log('见过', seen.has(id))` 和 `seen.add(id)`。把 `lookup('99')` 临时换成 `lookup('1')`，连续查两次 1，预期 false、true。切到第二个工厂实例又从 false 开始。这里只记录访问，下一题需要自己判断成功的时机。

<span id="独立练习"></span><span id="自测与验收"></span>

## 换成一个可能发送失败的投递函数

实现 `createDispatch(source, send)` 返回一个任务函数。给它任务编号，找不到地址就返回 false 且不发送。找到时发送一次，成功才记住编号并返回 true。同实例重复编号返回 false，另一实例可重发，发送抛错后仍可重试。全部同步。

用 `pnpm practice:types -t P38` 复测。

::: details 用假发件箱
只存调用时收到的地址。两次调用同一编号，再新建一个工厂实例观察次数。
:::

::: details 想一想写入时机
`Set<string>` 的 has 和 add 可追踪已成功的编号。把一次失败放在「调用」和「记录完成」之间，哪一个动作不能提前？
:::

想检验是否按编号去重，让两个编号都指向同一邮箱。若第二次投递丢失，查一查你实际记住的是什么。

## 传进来的函数还可以做什么

前面的记录函数只打印一行文字。如果它还要查询另一位用户，第一笔查询会先结束吗？把这个实验保存为 `learning/nested.ts`。

```ts [learning/nested.ts]
function lookup(id: string, log: (id: string) => void) {
  console.log('查', id)
  log(id)
  console.log('返回', id)
}
function trace(id: string) {
  if (id === '1' && process.argv[2] === 'again') lookup('2', trace)
}
lookup('1', trace)
```

先运行 `node learning/nested.ts`，再只加一个参数 `again`。第二次在「查 1」与「返回 1」之间插入了「查 2」「返回 2」。第一笔还在等 `log(id)` 返回，同一个函数又被调用了，这叫**重入**。编号 2 不满足条件，所以不会再查下去。你能指出这次执行中哪一行决定了第二次调用能不能发生吗？

到这里，传哪个记录函数由调用者决定。如果下一次由框架接手，它怎么知道应该把依赖传到哪个位置？
