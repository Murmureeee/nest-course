# 第一次写异步调度

[02.05](../courses/02/05.md) 里你测到了峰值 2。接下来要自己决定谁能开始工作。先在 `learning` 下做三个互不依赖的小实验。每次只改一处。已经能手写其中一步，可以直接跳到还拿不准的那一步。

## 读懂一项任务 {#task}

打开 `exercises/phase-02/starter/budget.ts`，暂时不改。把 `readonly (() => Promise<T>)[]` 从里面往外读。用「查姓名」替换抽象字母，`T` 在这一次就是 `string`。

| 一层一层看 | 这一层能拿来做什么 |
| --- | --- |
| `Promise<string>` | 等待一个姓名，也可能失败 |
| `() => Promise<string>` | 调用一个不需要参数的函数，才开始查询 |
| `(() => Promise<string>)[]` | 按顺序放着很多这样的函数。取出一项时还没启动 |
| `readonly` | 调用者给了只读数组，要另外记录轮到哪个位置，不能靠 `shift` 删除第一项 |
| 返回 `Promise<string[]>` | 最后等到一份姓名列表。输入的任务给数字时，结果就应当是数字列表 |

尖括号里的 `T` 是可替换的类型参数，称为**泛型**。它让输入和输出约定同一种结果类型。看下面的 `first`，函数名之后的 `<T>` 先给类型起名，参数圆括号之后的 `: Promise<T>` 说明函数交回什么。保存为 `learning/first.ts`，运行 `node learning/first.ts`。

```ts [learning/first.ts]
async function first<T>(jobs: readonly (() => Promise<T>)[]): Promise<T> {
  const job = jobs[0]
  if (job === undefined) throw new RangeError('缺少第一项')
  console.log('已取出')
  return await job()
}

const read = async () => {
  console.log('开始读')
  return 'Mei'
}
console.log(await first([read, read]))
```

预期依次为「已取出」「开始读」「Mei」。虽然放了两个函数，也只调用了一次。把最后一行改成 `console.log(await first([async () => 42]))`，这次 `T` 是数字。再试 `first([])` 并用 [02.04 的 try / catch](../courses/02/04.md#catch) 等待它。`RangeError` 表示值超出允许范围。这个小函数必须取到第一项，**正式练习允许空列表**，别把示例的空输入规则搬过去。

项目开启了数组越界检查。即使写了下标，取出的一项也可能是 `undefined`。把它先存在变量里，检查过再调用。用 `let` 记录会变化的数字，用 `const results: T[] = []` 声明一个存放结果的数组。

## 后来的先做完，怎样排回原位 {#order}

两个人登记到访，甲先领 0 号，乙后领 1 号。甲多等一轮，乙先填完姓名。我们要按领号顺序打印。保存为 `learning/seats.ts`，运行 `node learning/seats.ts`。

```ts [learning/seats.ts]
import { setImmediate as turn } from 'node:timers/promises'

let next = 0
const names: string[] = []
async function sign(name: string) {
  const index = next
  next += 1
  console.log('领', index)
  if (name === '甲') await turn()
  names[index] = name
  console.log('完成', index)
}

await Promise.all([sign('甲'), sign('乙')])
console.log(names.join(''))
```

| 当时执行到哪里 | 共享的 next | 这次调用自己保存的 index | 已填的格子 |
| --- | ---: | ---: | --- |
| 甲在等待 | 1 | 0 | 都空 |
| 乙已经交回 | 2 | 1 | 只有格子 1 有乙 |
| 甲继续 | 2 | 0 | 格子 0 是甲，格子 1 是乙 |

`next` 在两次调用外，大家都能看见。`index` 在函数里，每次调用各留一份。[闭包](./http.md#instance)让两个调用都能读到同一个 `next`。`join('')` 把数组里的文字连起来。完成顺序是 1、0，最后一行依然是「甲乙」。

**制造一次错位。** 把 `names[index] = name` 换成 `names.push(name)`。输出会变成什么？改回去，再只把 `next += 1` 移到等待那行后面。观察两个人领到的号。

::: details 核对两次故障
`push` 按完成先后追加，结果是「乙甲」。第二次甲拿着 0 等待时，共享数字仍是 0，乙也领到了 0。先写入的乙被甲覆盖，最后只有甲。要在等待前完成取号和更新，恢复后用自己已经记住的位置写入。
:::

## 已经出错了，还要等谁 {#stop}

一份保存成功得慢，另一份马上拒绝。把下面的程序保存为 `learning/finish.mjs`。先预测 catch 会不会等到慢的那一份，再运行 `node learning/finish.mjs`。

```js [learning/finish.mjs]
import { setImmediate as turn } from 'node:timers/promises'

async function slow() {
  await turn()
  console.log('另一份完成')
}
const jobs = [slow(), Promise.reject(new Error('先失败'))]
try {
  await Promise.all(jobs)
} catch (error) {
  console.log(error.message)
}
const states = await Promise.allSettled(jobs)
console.log(states[0].status, states[1].status)
console.log('确认已收尾')
```

`Promise.reject` 制造一个失败的 Promise。先出现「先失败」，`Promise.all` 已把错误交给 catch。工作仍在继续，接着才出现「另一份完成」。`Promise.allSettled` 等每一项都结束，无论成败都给一条记录。它再次观察同一组 Promise，不会把工作再做一遍。`fulfilled rejected` 按输入顺序表示第一项成功、第二项失败。

**把慢任务的打印改成 `throw new Error('后失败')`。** 谁先失败？`states[0].reason.message` 又是什么？

::: details 两种顺序不能混用
最先打印「先失败」，但 `states[0]` 对应第一份输入，里面却是「后失败」。如果按数组顺序挑第一个拒绝，就可能弄错时间顺序。第一次捕获时就记住原因，等其他已经开始的工作收尾再交回它。失败标志和原因分开记，因为 JavaScript 甚至允许 `throw undefined`。
:::

## 回到调度练习，先画一个空位 {#plan}

上面的 `sign` 每次只做一件事。现在想象两个执行者，每人一次只领取一项。一个先完成，另一个还在等。前者应该什么时候再去看下一项？试着把这三步写在纸上再写代码。

1. 一位执行者重复领取，直至没有下一项或已经观察到失败。可以复习 [02.02 的循环](../courses/02/02.md#turn)。每轮开始时要保留什么数字，才知道完成后填哪格？
2. 让两位执行者共享领取位置，像刚才的甲乙一样分别等待自己的工作。给定 `limit` 时，`Math.min(limit, tasks.length)` 表示人数最多取这两个数里较小的那个。想保存多份执行中的工作，`const running: Promise<void>[] = []` 表示我们只等它们结束，结果放在另一个数组里。
3. 调用任务和等待结果要一起放进 `try`。普通函数可以在返回 Promise 之前就同步抛错。哪一层负责第一次出错后通知其他人停领？哪一层能确认在途工作已经结束，并把原错误交还调用者？

**先不写完整循环。** 只做一个人的版本，用三张写着 A、B、C 的纸条，在每张下面写「开始、完成」。再改成两人时，画出 A 一直没完成的情况。如果 B 完成后 C 仍被挡住，找找是不是在等一整批。带着时间线回到 [02.05 逐项验证](../courses/02/05.md#practice)。
