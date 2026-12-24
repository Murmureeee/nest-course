# 一个字节什么时候能到

假设只下载两个字母 A、B。有人坚持必须先读完整份文件才能发送。我们故意等到客户端看到 A 才交出 B，这样一次实验就能区分两种做法。第一次做完[首块实验](#first)就可以回到 [02.07](../courses/02/07.md#measure)。做第二阶段中断练习时再回来读[取消和损坏](#close)。

## 谁能读，谁能写 {#read}

在根目录运行 `node -e "const {Readable}=require('node:stream'); Readable.from(['A','B']).on('data', console.log)"`。你会依次看到 A、B。命令里的 `require` 在这里用来取得内置模块，接下来在文件里仍用 `import`。

- `Readable` 是可读流，能陆续提供数据。`Readable.from` 用已有的几项值做一个练习用的源。收到一块数据就触发 `data`，`on` 每次都听，`once` 只听一次。HTTP 服务端的 `req` 可以读，`res` 可以写。到了客户端，收到的响应反过来是可读的。
- `PassThrough` 既能写也能读，写进去的字节原样从另一端出来。`source.write('A')` 先送 A，暂时不表示结束。`source.end('B')` 才交出 B 并宣布后面没有了。
- `pipeline(source, res)` 把源接到响应，按接收速度传送，源读完会正常结束响应。我们使用 `node:stream/promises` 的版本，返回的 Promise 表示这段传输是否完成。不要提前再调用一次 `res.end()`。

### 先把一行回复换成一条流

如果 `pipeline` 还是很抽象，先做一次更小的替换。把 [01.05 开头的监听器](../courses/01/05.md#listener)另存成 `learning/hello-stream.ts`，顶部加两行导入。

```ts
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
```

只把回调里的 `res.end('hello')` 替换为下面两行。每个请求各自创建一个源。传输失败时，`catch` 接住被拒绝的 Promise，关闭损坏的响应。

```ts
const source = Readable.from(['A', 'B'])
pipeline(source, res).catch(() => res.destroy())
```

停掉自己之前监听 3100 的服务，A 运行 `node learning/hello-stream.ts`，B 运行 `curl.exe -i http://127.0.0.1:3100/abc`。再发一次，两次都应得到 AB。换成 `['A', 'C']`，保存重启再测。测试结束后在 A 按 Ctrl+C。

你已经亲手接通了两端。可是只看到 AB，怎样证明 A 能在 B 准备好**之前**到达呢？

## 第一次只追踪 A 和 B {#first}

保存为 `learning/pipe.ts`，运行 `node learning/pipe.ts`。这段程序用 [withServer](../courses/01/10.md#isolation) 自己发一次请求，结束后释放端口。先只读到 `createServer` 的右花括号，再在下半段找 `source.end('B')`。忽略另外两个分支。

```ts [learning/pipe.ts]
import { createServer, get } from 'node:http'
import { PassThrough } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { withServer } from '../examples/http/listen.ts'

const mode = process.argv[2]
const source = new PassThrough()
const closed = new Promise<void>((resolve) => source.once('close', resolve))
source.write('A')
const server = createServer((_req, res) => {
  res.setHeader('Content-Type', 'text/plain')
  pipeline(source, res).catch(() => res.destroy())
})

await withServer(server, async (base) => {
  await new Promise<void>((resolve, reject) => {
    const req = get(base, (res) => {
      let received = ''
      res.setEncoding('utf8')
      res.on('data', (part: string) => {
        received += part
        if (received !== 'A') return
        console.log('首块', received)
        if (mode === 'cancel') res.destroy()
        else if (mode === 'fail') source.destroy(new Error('模拟故障'))
        else source.end('B')
      })
      res.once('error', () => {
        if (mode !== 'cancel' && mode !== 'fail') reject(new Error('意外中断'))
      })
      res.once('close', () => {
        console.log(received, res.complete)
        resolve()
      })
    })
    req.once('error', reject)
    req.setTimeout(3000, () => req.destroy(new Error('没有收到数据')))
  })
  await closed
  console.log('源关闭', source.closed)
})
```

1. 第一行输出 `首块 A`。服务端此时还没有 B，客户端已经读到了 A。假如先把整个源收进数组，双方都会一直等着对方，约三秒后会出现超时。
2. 客户端见到 A 后，实验程序才补上 B。第二行 `AB true` 里，`complete` 是客户端对这次 HTTP 消息是否接收完整的判断。这里只有一个字节能先发，故意让它单独到达。通常一次写入可能分几次到，几次写入也可能合并。
3. 第三行 `源关闭 true`。`closed` 是我们在开始前就登记好的 Promise，只等源的 `close` 事件。`Promise<void>` 表示只关心事情何时结束，不需要它交回具体值。即便事件早已发生，现在也能等到结果。

本例只发一个请求，故意让同一个程序既控制源又扮演客户端。正式服务每个请求都需要自己的源。这里收集两个字母是为了看清输出，转发大文件时不要累积整份正文。

回到 [02.07 用户导出实验](../courses/02/07.md#measure)。

## 再看取消和损坏 {#close}

保持同一个文件，分别运行以下两次。先指出是哪一侧主动停止，再核对结果。

```powershell
node learning/pipe.ts cancel
node learning/pipe.ts fail
```

| 命令 | 哪一端先做了什么 | 另一端发生什么 |
| --- | --- | --- |
| `cancel` | 客户端读到 A 就销毁自己的响应流 | 服务端的写入端提前关闭，pipeline 失败并清理源 |
| `fail` | 数据源送出 A 后主动报错 | pipeline 终止响应，客户端读不到完整结尾 |

两次都应得到 `首块 A`、`A false` 和 `源关闭 true`。所以单看收到的文字无法确定哪端先停。`destroy()` 发起销毁，`closed` 才表示关闭已经完成。`close` 也可能出现在正常传输中，需结合 `complete` 判断。服务端的 `finish` 只说明本端交完数据。别用传入的 GET 请求体已读完来推断下载结束。

**试着解释一个危险的修法。** 如果传完 A 后再拼一段错误 JSON，并把响应当作成功结束，客户端看到的文件会是什么内容？如果要在错误时展示清楚的状态，必须在何时判断？

::: details 区分打开之前和传输途中
在真正送出内容前，打开源的函数有可能直接抛错。响应未发头而且还可写时，能按[问题详情](./http.md#send)回复一个安全的 500。进入 pipeline 后，失败可能已经销毁响应，即使还没发头也要检查 `res.destroyed`。传了一部分就只能终止损坏的传输。给客户端一个完整结束信号会让它误把拼接的内容保存下来。
:::

回到 [02.08 检查日报的错误和中断](../courses/02/08.md#practice)。
