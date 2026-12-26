---
prev: false
next: false
---

# 共享状态与对象生命周期

**Lin 和 Bo 同时生成自己的工单日报。两份文件都下好了，抬头却全是「Bo 的工单」。**

只要会读函数和对象就能试。这个错误在同一个 JavaScript 线程上就能复现。先在纸上找找，哪个瞬间有机会把名字换掉？

## 先猜　创建了两个函数，里面的对象也有两份吗？

`makeReport` 接收一个对象，返回一份生成日报的函数。先把姓名写进去，等一下，再读出来。`await Promise.resolve()` 让当前函数把执行机会交出去，方便我们稳定复现这件事。

```ts
type Viewer = { name: string }

function makeReport(viewer: Viewer) {
  return async (name: string) => {
    viewer.name = name
    await Promise.resolve()
    return viewer.name + ' 的工单'
  }
}

const shared = { name: '' }
function createRequest() {
  const viewer = process.argv.includes('--shared') ? shared : { name: '' }
  return makeReport(viewer)
}
```

```ts
const first = createRequest()
const second = createRequest()
console.log(await Promise.all([first('Lin'), second('Bo')]))
```

上面摘出了这次要走的两段代码。加上 `--shared`，两个函数都会拿到同一份 `shared`。不加这个开关，每次创建函数都配一个新的 `viewer`。`Promise.all` 要等两份报告都准备好，但它收到数组之前，数组中的两个调用已经从左到右启动了。

## 在纸上排一下顺序

在[仓库根目录](../guide/index.md)先跑共享版。

```powershell
node labs/concepts/design.ts --shared
```

| 时间 | Lin 的函数 | Bo 的函数 | 此刻 `shared.name` |
| --- | --- | --- | --- |
| ① | 写入 Lin，遇到 `await` | | Lin |
| ② | | 写入 Bo，遇到 `await` | Bo |
| ③ | 恢复执行，读姓名 | | Bo |
| ④ | | 恢复执行，读姓名 | Bo |

输出里有两份 `'Bo 的工单'`。这次可以确定，两个函数各自都收到正确的参数，出问题的是它们后来读了**同一个可变对象**。

## 只改创建位置

```powershell
node labs/concepts/design.ts
```

这次分别看到 `'Lin 的工单'` 和 `'Bo 的工单'`。想一想，`makeReport` 的实现改过一个字吗？

创建对象的代码决定谁能用到同一个对象、这份状态要留多久。这就是在考虑对象的**生命周期**。如果只为打印姓名，直接把 `name` 留在每次调用的局部变量里更简单。这里特意把它装进 `viewer`，是想让你看到共享范围的影响。

## 只用一个函数，能不能把名字写对？

试着把共享范围再放大一点。两个人都调用同一个函数，连函数都不用新建。只准改姓名的保存位置，怎样才能让两边都拿到自己的名字？

::: details 想好后再打开
```ts
async function reportFor(name: string) {
  await Promise.resolve()
  return name + ' 的工单'
}
```

```powershell
node labs/concepts/design.ts --local
```

这次 `first === second` 是 `true`，两份日报却都正确。每次调用有自己的 `name` 参数。`await` 只让出执行机会，恢复后读到的还是本次调用的值。共享函数很平常，需要格外留意的是被不同调用轮流改写的状态。
:::

给它换个业务。假如两个人同时导出发票，数据库连接池、公司的固定抬头和当前这张发票的收件地址分别能共享到什么范围？两个公司能共用一个写着公司抬头的变量吗？

## 换到 Nest 里，谁负责创建？

用参数接收 `viewer`，创建它的任务就交给了调用方。这是依赖注入最朴素的样子。倘若我们再多一个模块要生成日报，总不能让每个地方都记住该创建几份吧？

想继续研究，可以只选其中一个问题。

1. **怎么给同一段代码换一个实现？** 执行 `node examples/types/factory.ts`。查数组和查 `Map` 是两套实现。`directory` 两次都只调用 `read`，所以都能查到 Lin，对不存在的编号都返回「无记录」。
2. **同一个名字能不能找到同一个对象？** 执行 `node examples/types/values.ts`。两个分别创建的 `Symbol('counter')` 描述相同，拿第二个去查第一个登记的值却会得到 `undefined`。这就是为什么要把注入令牌导出，给两边用同一份。
3. **什么时候可以复用？** [Mini IoC 容器实验](./ioc.md)中，两条依赖路径可以共用一只时钟。今天这两份日报却不能共用「当前用户」。再去看 [Reflect 元数据](./metadata.md)，就能把「知道要找谁」和「该复用哪一个实例」分开。

## 动手小练

拿出 [01.04 的 `TicketsService`](../nest/01/04.md)。里面的工单数组和刚才的 `viewer` 能放在相同的生命周期里吗？

::: details 对照思路
内存阶段，两次请求希望读到同一批工单。每次重新创建一份空数组，刚新增的工单马上就找不到了。当前用户却只属于本次请求。可以让共享服务接收本次的用户参数，或者像 [04.06](../nest/04/06.md) 那样，把本次请求的身份放进独立上下文。没有必要为了改一处署名，把所有服务都改成每次请求重建。
:::

---

[回到 01.05 跨模块协作](../nest/01/05.md) · [回到 02.03 Provider 作用域](../nest/02/03.md) · [查看七个原理专题](./index.md)
