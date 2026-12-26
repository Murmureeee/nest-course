---
prev: false
next: false
---

# JavaScript 与 TypeScript · 姓名怎么自己变了？

**Lin 交来一张工单。你记下报修人，打算等会儿打印。过了一会儿，纸上却变成了 Bo。**

有人说，给参数加上 TypeScript 类型，就能防止这种事。咱们试试。

## 先猜　两行都记下 Lin 了吗？

看这段代码。`readLater` 现在只做准备，等你调用它返回的函数，才真正打印。

```ts
type Profile = { name: string }

function readLater(user: Profile) {
  const snapshot = user.name
  return () => ({ snapshot, current: user.name })
}

const lin = { name: 'Lin' }
const read = readLater(lin)
const second = lin
second.name = 'Bo'
console.log(read())
```

别急着往下翻。`snapshot` 和 `current` 各是什么？再猜一个，`lin === second` 是真还是假？

## 跑一遍　只换一种赋值方式

在[课程仓库根目录](../guide/index.md)运行。暂时只看每次输出的第一行。

```powershell
node labs/concepts/language.ts
node labs/concepts/language.ts --copy
```

| `second` 怎么来 | 和 `lin` 是同一个对象吗 | `snapshot` | `current` |
| --- | --- | --- | --- |
| `lin` | true | Lin | Bo |
| `{ ...lin }` | false | Lin | Lin |

`snapshot` 早就读出了一个字符串。`current` 那一栏要等打印时，才回到 `user` 指向的对象里读 `name`。

第一轮，`lin` 和 `second` 拿着同一份对象引用。你从任何一个名字进去修改，另一边下次读到的都是新值。第二轮把属性展开到一个新对象里，改的是新对象的 `name`。

外面的 `readLater` 明明已经运行完了，里面的小函数为什么还能找到 `user` 和 `snapshot`？函数会保留对创建它时所处环境的访问，这就是**闭包**。它不会自动帮你把所有对象拍成快照。

::: tip 再想一层
假如姓名藏在 `profile.owner.name` 里，`{ ...profile }` 只复制外面一层。两个对象里的 `owner` 仍可能指向同一个人。想记录当时的姓名，可以直接把当时读到的字符串存下来。
:::

## 再猜　写了 string，数字会自动变成字符串吗？

回头看同一条命令剩下的两行。输入是合法 JSON，解析后我们还特意写了 `as Profile`。

<<< @/../labs/concepts/language.ts

输出是 `断言后 number 42`，随后程序拒绝了非字符串姓名。**类型断言会改变编辑器如何看待这个值。运行时的值还是原来的 42。** 所以在系统入口，先把外部数据当作 `unknown`。只有检查过对象、字段和字段类型，才去调用字符串的 `trim`。

这和前半课有什么关系？两次都得问同一个问题，「程序真正运行到这里时，手里拿到的到底是什么？」

## 动手小练　能解析，就一定能用吗？

```powershell
node examples/types/input.ts
node examples/types/state.ts
```

第一条把坏掉的 JSON、类型不对的姓名、只剩空格的姓名分开。找到 `syntax`、`field`、`empty` 各自在哪一步返回。第二条先打印「交给Lin」，试图再领一次时，得到「已离开待处理状态」。

::: details 为什么第二个程序里的 by 有时候能读，有时候不能读？

<<< @/../examples/types/state.ts

`Ticket` 列出三种可能。走到 `case 'claimed'`，TypeScript 才能确定这一种有 `by`。这叫**收窄**。试着把 `ticket.by` 移到 `case 'open'` 里，看看编辑器在提醒什么，再把它移回原位。状态能不能从一个变成另一个，还是由 `claim` 运行时判断。
:::

再往下，`import type` 也会在编译后消失。想看一次真实的编译结果，可以去做 [Reflect 元数据实验](./metadata.md)。类型断言的边界也可以对照 [TypeScript 手册](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)。

---

[回到 01.06 请求校验](../nest/01/06.md) · [查看七个原理专题](./index.md)
