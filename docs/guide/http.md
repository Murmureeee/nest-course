# 服务端怎样保存一条记录

你已经会发请求。现在换到收件的一端，跟着用户「小林」从一段文字走到名单里。第一次只做[收件](#body)，下一次看[保存](#save)。遇到两次请求互相影响，再看[一份名单能用多久](#instance)。这里用的都是教学用户，工单还留给你独立设计。

## 01.08 · 从字节中取出姓名 {#body}

先练收件。假设网络送来一小段文字 `{"name":" 小林 ","admin":true}`，在「小」字中间分了两次送到。要打印干净的姓名，哪些事必须先做？

把下面的完整实验存到 `learning/letter.ts`。在根目录运行 `node learning/letter.ts`。它在本机模拟分块，先不启动服务。读代码时从**最后一行**开始，把输入带进函数。

```ts [learning/letter.ts]
function readName(text: string) {
  const bytes = Buffer.from(text)
  const parts = [bytes.subarray(0, 11), bytes.subarray(11)]
  let input: unknown
  try {
    input = JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    return 400
  }
  if (typeof input !== 'object' || input === null) return 422
  if (!('name' in input) || typeof input.name !== 'string') return 422
  const name = input.name.trim()
  if (name.length === 0) return 422
  return JSON.stringify({ name })
}

console.log(readName('{'))
console.log(readName('null'))
console.log(readName('{"name":"   "}'))
console.log(readName('{"name":" 小林 ","admin":true}'))
```

1. `Buffer.from` 把文本编成字节。`subarray(0, 11)` 取前 11 字节，`subarray(11)` 取余下的。最后这个输入的前 10 字节刚好到空格，第 11 字节只是「小」的开头。`concat` 重新拼成一份字节后才转回文字。`JSON.parse` 再把文字解析成值。第一组少了右括号，解析时抛错，`catch` 立刻返回 400。
2. `let` 声明一个后面能重新赋值的变量。`unknown` 提醒 TypeScript 先别假定里面有姓名。`typeof null` 也会给出 `'object'`，所以单独排除它。`||` 任一条件成立就返回，左边已成立时会跳过右边。第二组在这里得到 422。
3. `'name' in input` 检查属性存在，接着确认值是文字。确认后才能调用 `trim()` 去首尾空白。第三组去掉空格后一字不剩，也返回 422。最后一组只拿出允许的字段，输出 `{"name":"小林"}`。即使 `admin` 随原文送到了，输出对象也没给它留位置。

**只换一个值。** 把最后的姓名改成数字 `7`，注意移除数字两边的引号。先指出会在哪一行停，再运行。如果遇到 `trim is not a function`，检查是否漏掉了字符串类型检查。再把最后一行恢复，换成切在第 12 字节，两处 `11` 要同时改。姓名应该仍然完整。

### 换成真的请求，怎么知道收齐了

打开 `examples/http/server.ts`。刚才的 `parts` 已经准备好，真实的 `req` 得等发送者陆续交来字节。先只读 `const chunks` 到循环结束。这里 `maxBody` 是 16 × 1024 字节。

<<< ../../examples/http/server.ts#create

- `async function` 声明内部可以等待的函数。调用它先拿到一个 Promise。`for await … of` 每等到一块才进入一次循环，正常读完后才往下走。`Buffer[]` 表示装字节块的数组。`size += part.length` 等于把这一块的大小加到旧值上。假设先来 10 KiB，再来 8 KiB，累计到 18 KiB 时第二块不会存下，最终返回 413。
- 头里的 `application/json; charset=utf-8` 只需要分号前的类型。`?.` 遇到缺值就停止这条取值链。类型不对时 `req.resume()` 让剩余数据继续流过并丢弃，服务直接选 415。网络读取本身也可能失败，外层还要接住这层 Promise 的拒绝。
- 解析成功，`addUser` 才接到值。刚才为观察顺序直接打印了数字，真实请求还要把状态和正文写回去。下一节再接上这一步。

回到 [01.08 换正文做实验](../courses/01/08.md#practice)。

## 01.09 · 哪一行改变了名单 {#save}

这次直接调用用户服务正在用的函数，暂时省去发请求。把下面的完整程序存为 `learning/register.ts`，在根目录运行 `node learning/register.ts`。`../` 从当前文件所在的 `learning` 退到上一层，才找得到 `examples`。三个短编号代表三次不同的提交。

```ts [learning/register.ts]
import { initialUsers, addUser } from '../examples/http/users.ts'

const users = initialUsers()
const guest = { name: ' 小林 ', email: 'Lin2@example.org', admin: true }
console.log(addUser(users, null, 'r1').status, users.length)
console.log(addUser(users, guest, 'r2').status, users.length)
console.log(addUser(users, guest, 'r3').status, users.length)
const saved = users.find((user) => user.email === 'lin2@example.org')
console.log(saved?.id, saved?.name)
console.log(initialUsers().length)
```

先遮住最后两行输出。`r1` 的姓名不合法，`r2` 用一个新邮箱，`r3` 再用相同邮箱。哪一次能让人数从 2 变为 3？

::: details 核对状态和人数
依次是 `422 2`、`201 3`、`409 3`。`r2` 把邮箱转为小写，存进名单的姓名也去掉了两头的空格，所以能查到 `3 小林`。最后调用 `initialUsers()` 又创建了另一份名单，人数为 2。用已有邮箱 `lin@example.org` 再跑一次，看看哪行变成 `undefined undefined`，为什么？
:::

对照 `examples/http/users.ts`。先从底部往上找唯一的 `users.push`，再找哪些 `return` 会在它之前退出。邮箱的格式规则可以先当作一次通过或拒绝的判断。

<<< ../../examples/http/users.ts#addUser

- `errors.push` 累积的是问题，`users.push` 添加的是用户。`some` 只要遇到一个已存在的邮箱就返回真。`String(users.length + 1)` 先算 2 + 1，再变成文字 `'3'`。这里没有删除操作，若允许删除，就有重复分配编号的风险。
- `{ ...result.body, errors }` 把已有正文的字段复制进一个新对象，再加上 `errors`。这次复制的是自己刚生成的问题详情。若照样把未经筛选的 `input` 展开进用户记录，就可能连 `admin` 也存下了。
- `return { status: 201, location: …, body: user }` 只是交给下一层的三个值。`body` 里没有额外的 `data`。HTTP 的 `Location` 是一个响应头，下一步才会发出。

### 把函数的结果真正发出去 {#send}

用创建成功那一行代入 `examples/http/server.ts` 中的 `send`。参数 `location?: string` 的问号表示允许没有这个字段。状态是 201，就先设置 Location，再设状态和 JSON 类型，最后只把 `result.body` 转成文字。若发出整个 `result`，客户端想读的姓名就被多包了一层。

<<< ../../examples/http/server.ts#send

再用失败的一行代入。课程把错误写成「问题详情」，正文这次也带 `status` 和 `requestId`。用相同的 ID 对照响应头和日志。下面这个函数既可在教学代码里阅读，也能在练习里按相同契约构造结果。`type` 用稳定网址标识错误类别，不需要联网访问它。

<<< ../../examples/http/users.ts#problem

回到 [01.09 同时提交两次](../courses/01/09.md#parallel)。

## 01.10 · 一份名单能用多久 {#instance}

为什么 `register.ts` 连续三次都能看到同一个 `users`？因为只在开头创建一次。把这个决定放进服务，会有三个位置可选。先只看下面前五行，想象启动两份服务，每份收到三次请求。

<<< ../../examples/http/server.ts#factory

`createUserServer` 是一个**工厂函数**，每调用一次造一份服务，`return` 把它交出去。里面的请求回调在工厂返回之后，仍能取到创建时那一份 `users`。函数能记住定义时周围的变量，这种现象叫**闭包**。

| 把初始化放在哪里 | 何时得到新值 | 你能验证的后果 |
| --- | --- | --- |
| 整个文件的最外层 | 这个模块首次加载时 | 同进程两份服务可能共用同一名单 |
| 工厂内部、请求回调外 | 每创建一个服务时 | 同服务可读回，另一份服务看不到新增者 |
| 请求回调内 | 每次有人请求时 | 刚创建的用户，下个请求又找不到了。请求 ID 恰好需要这样每次生成 |

**动手体会一次。** 只改 `register.ts` 的查找行，把 `users.find` 换成 `initialUsers().find`。上面仍有 `201 3`，下面却查不到小林。哪一种位置能造成这种故障？改回去复测。然后合上这张表，画出两份服务各自的名单。

### 把前面几段连起来 {#dispatch}

在 `server.ts` 里，`dispatch` 根据方法和路径选一件事做。先只读包含 `GET` 和 `POST` 的两行，再看错误路径。

<<< ../../examples/http/server.ts#dispatch

以 POST 为例，先等 `create` 收齐正文并得到业务结果，再把结果交给 `send`，最后 `return` 退出本次派发。外面的 `createServer` 不会替我们等待异步结果。工厂末尾的 `.catch(...)` 专门接住意外失败。还能写响应就回安全的 500，已经发出了内容就终止连接，不能再发第二份状态。

**轮到你接一条线。** 先在 A 停止自己之前启动的服务。在 `learning` 下新建 `visits.ts`，借用 [01.05 的监听器](../courses/01/05.md#listener)。把创建服务的部分放到一个函数内，`listen` 留在外面。每收到一次 `GET /ping` 就返回到访次数，连发两次应依次看到 1、2，重启后第一次又是 1。A 运行 `node learning/visits.ts`，B 用 `curl.exe -i http://127.0.0.1:3100/ping` 连发两次。

::: details 卡在计数器时再看
在你选定的位置写 `let count = 0`，每次符合条件就让 `count += 1`，再发送 `JSON.stringify({ count })`。创建服务的函数要 `return` 这份服务，外面才能对结果调用 `listen`。始终得到 1 就找哪一行又把它设回了 0。只更换本地实验文件，不要改示例。
:::

回到 [01.10 用测试检查两个实例](../courses/01/10.md#isolation) 或 [01.11 第一项工单测试](../courses/01/11.md#detail)。
