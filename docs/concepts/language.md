---
prev: false
next: false
---

# 对象引用与 TypeScript 类型收窄

**Lin 交来一张工单。你记下报修人，打算等会儿打印。过了一会儿，纸上却变成了 Bo。**

会读对象和函数就能试。今天只用 [课程仓库](../guide/index.md) 的 `nest-course` 根目录，不用启动服务。先弄清楚打印时读的是哪个对象，再看 TypeScript 能不能帮我们守住外部输入。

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

第一条命令按上面的写法运行。第二条只把赋值那行改成 `const second = { ...lin }`。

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

### 多包一层，结果会变吗？

现在把姓名藏到 `owner` 里面。假如只展开最外层，`profile === other` 和 `profile.owner === other.owner` 会同时为假吗？

```ts
const profile = { owner: { name: 'Lin' } }
const other = { ...profile }
other.owner.name = 'Bo'
```

```powershell
node labs/concepts/language.ts --nested
node labs/concepts/language.ts --nested --copy-owner
```

第一次外层不同，`owner` 却还是同一个对象，原对象也读到了 Bo。第二次改成 `{ ...profile, owner: { ...profile.owner } }`，连准备改动的那层也重新创建，原来的姓名才留下 Lin。这个例子只需要复制这两层。要是需求仅仅是「保留开单时的姓名」，直接保存那个字符串就够了。

## 再猜　写了 string，数字会自动变成字符串吗？

换个输入。假如别人发来一段合法的 JSON，姓名却填成了数字。你想把结果交给 `readLater`，于是特意写了 `as Profile`。这行 `typeof` 会输出什么？

```ts
const input: unknown = JSON.parse('{"name":42}')
const declared = input as Profile
console.log('断言后', typeof declared.name, declared.name)
```

```powershell
node labs/concepts/language.ts --assert
```

输出是 `断言后 number 42`，随后程序拒绝了非字符串姓名。**类型断言会改变编辑器如何看待这个值。运行时的值还是原来的 42。** 所以在系统入口，先把外部数据当作 `unknown`。只有检查过对象、字段和字段类型，才去调用字符串的 `trim`。

试着把下面四个条件从上往下读。为什么还要排除 `null`？它在 JavaScript 里的 `typeof` 恰好也是 `'object'`。不先排除它，下一步用 `in` 查字段就可能出错。每经过一道条件，能走到下一步的值就少一类。

```ts
if (
  typeof input === 'object' &&
  input !== null &&
  'name' in input &&
  typeof input.name === 'string'
) {
  console.log(input.name.trim())
} else {
  console.log('拒绝非字符串姓名')
}
```

## 动手小练　能解析，就一定能用吗？

```powershell
node examples/types/input.ts
node examples/types/state.ts
```

第一条把坏掉的 JSON、类型不对的姓名、只剩空格的姓名分开。找到 `syntax`、`field`、`empty` 各自在哪一步返回。第二条先打印「交给Lin」，试图再领一次时，得到「已离开待处理状态」。

::: details 为什么第二个程序里的 by 有时候能读，有时候不能读？

<<< @/../examples/types/state.ts

`Ticket` 列出三种可能。走到 `case 'claimed'`，TypeScript 才能确定这一种有 `by`。这叫**收窄**。最后的 `never` 表示按目前列出的分支，已经没有其他可能了。以后加了状态却漏写分支，编译器会在这里提醒你。
:::

### 让两种检查各拦一次

在 `examples/types/state.ts` 的 `case 'open'` 中，临时把 `return '等人接'` 换成 `return ticket.by`。保存，看编辑器，也可以只检查这个文件。

```powershell
pnpm exec tsc --ignoreConfig --strict --noEmit --skipLibCheck examples/types/state.ts
```

这条命令按本仓库的 TypeScript 版本，忽略整个工程的配置，单独用严格模式检查这一份文件，不输出 JavaScript。你会得到 `TS2339`。处于 `open` 状态的工单没有 `by`。恢复原来的返回值，重新检查，错误就消失了。

再运行 `node examples/types/state.ts`。明明类型检查已经通过，第二次领取为什么还会失败？因为 `claim` 接受的是整个 `Ticket` 类型。第一次领取后它已经不再是 `open`，运行时的判断保护了这条业务规则。直接用 Node 跑带类型的脚本，也不会自动替你做刚才那轮类型检查。

最后换个场景。订单有「未支付」和「已支付」两种状态，只有后者有支付时间。你会把支付时间设成所有订单都能省略的属性，还是分开写两种形状？试试让编辑器在未支付分支就能拦下一次错误的读取。再想想，别人从网络发来的数据又该在哪里检查。

再往下，`import type` 也会在编译后消失。想看一次真实的编译结果，可以去做 [Reflect 元数据实验](./metadata.md)。类型断言的边界也可以对照 [TypeScript 手册](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)。

---

[回到 01.06 请求校验](../nest/01/06.md) · [查看七个原理专题](./index.md)
