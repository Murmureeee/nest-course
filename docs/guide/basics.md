# 第一次读 JavaScript

[第一课](../courses/01/01.md)里，服务端查到的用户叫 Lin。这一页把同一件事拆开读。**读完第一小节就能回去看客户端，后面按需查。** 不计课时或进度。

## 怎样从一条记录里取姓名

JavaScript 是我们用来写程序的语言。Node.js 让电脑可以直接运行它。先在纸上读下面三行，没装工具也能跟上。

```js [learning/greet.mjs]
const user = { id: '1', name: 'Lin' }
const message = '你好，' + user.name
console.log(message)
```

1. 先看等号右边。`{ }` 把同一个人的资料放在一起，叫**对象**。`name` 是字段名，引号里的 `'Lin'` 是一段文字，叫**字符串**。`const user =` 给这个对象取名叫 `user`，这个名字不能再指向另一个值。
2. 点号按名字取字段。把 `user.name` 换成它的值，整行就成了 `const message = '你好，' + 'Lin'`。两段文字用 `+` 拼起来，得到 `'你好，Lin'`。
3. `console.log` 是一个能显示内容的**函数**。跟上一对括号就是调用它，括号里放要交给它的值，叫**参数**。这一行会在终端显示 `你好，Lin`。

只把 `user.name` 改成 `user.id`，会显示什么？要在电脑上验证，按[环境准备](./index.md#准备个人练习目录)打开目录，在编辑器里新建 `learning/greet.mjs`，保存上面三行，在终端运行 `node learning/greet.mjs`。每次修改后先保存再重跑。

::: details 对照推理 · 只改取值的字段
显示 `你好，1`。记录里两个字段一直都在，只是取出来的值变了。如果拼成 `user.names`，这个对象没有这个字段，取到 `undefined`，表示没有这个值。先查拼写，再查原始记录里有没有它。
:::

回到[第一课的客户端](../courses/01/01.md#client)。把 `res.status` 读成「从这次响应里取状态」，把 `res.json()` 读成「调用这个响应提供的函数，去读 JSON 正文」。

## 什么时候走哪条路

下面是另一个完整的小程序，单独保存为 `learning/choose.mjs`，运行 `node learning/choose.mjs`。`if` 后面放一道判断题，`===` 用来比较两边的值和类型。结果为真就执行第一对花括号里的代码，为假就执行 `else` 后的代码。

```js
const status = 200
if (status === 200) {
  console.log('显示姓名')
} else {
  console.log('检查状态')
}
```

`200` 是数字，`'200'` 是文字。先只给第一行的数字加上引号，预测后重跑。第二行仍在拿它与数字比较，所以这回打印「检查状态」。这解释了为什么从地址中拿到的数字文本需要检查和转换。[01.04](../courses/01/04.md)会用到这个区别。

## 函数什么时候运行

```js
function greet(name) {
  return '你好，' + name
}
console.log(greet('Mei'))
```

前三行只是定义一条规则。最后一行先算内层的 `greet('Mei')`。函数用 `name` 接住 `'Mei'`，`return` 把结果交还给调用者。外层实际执行的是 `console.log('你好，Mei')`。如果删去最后一行，整段就没有输出。

`const greet = (name) => '你好，' + name` 是这里的另一种写法。`=>` 左边是参数，右边的表达式算出返回值。如果右边用了花括号包着多行语句，要返回结果就显式写 `return`。把函数交给别的代码，约好有事发生时再调用它，就叫**回调**。[01.05](../courses/01/05.md)里，服务每次收到请求才来调用你写的函数。

## 如何从多人名单中找一个人

```js
const users = [{ id: '1', name: 'Lin' }, { id: '2', name: 'Mei' }]
const match = users.find((user) => user.id === '2')
console.log(match)
```

方括号把多条记录按顺序放在一起，叫**数组**。`users[0]` 是第一条。`find` 会把记录逐个交给括号里的函数。第一次比较 `'1' === '2'` 得到假，第二次得到真就停下，所以 `match` 是 Mei 的整条记录。若要找 `'99'`，两次都为假，最终得到 `undefined`。服务端拿到这个结果后才决定回 404。

## 从找一个人到筛一批人 {#list}

先读上一节的 `find`。现在要找出**所有**名字以 M 开头的人，按原顺序显示第二个。把下面的程序存为 `learning/list.mjs`，运行 `node learning/list.mjs`。第一次先跑到循环结束，再加下半段。

```js [learning/list.mjs]
const names = ['Lin', 'Mei', 'Ming']
for (const name of names) {
  console.log(name)
}

const matches = names.filter((name) => name.startsWith('M'))
const second = matches.slice(1, 2)
console.log(matches.length, second[0])
names.push('Mo')
console.log(names.length, matches.length, names.some((name) => name === 'Mo'))
```

- `for … of` 每轮取下一项，依次把 Lin、Mei、Ming 放进变量 `name`，花括号里的代码运行三次。先试着把 `console.log(name)` 改成 `console.log(name, name.startsWith('M'))`。哪两轮得到 `true`？
- `filter` 按同样的顺序把通过判断的项放进**新数组**。得到 `['Mei', 'Ming']`，`length` 是项数 2。`slice(1, 2)` 取下标 1 到 2 之前，新数组只有 `['Ming']`。所以第四行显示 `2 Ming`。
- `push` 只往原数组末尾追加。`some` 遇到第一项符合就回答 `true`，没有符合的才回答 `false`。最后一行是 `4 2 true`。`const` 固定名字指向的数组，数组里仍可增减记录。把追加提前到筛选之前，想好哪一个 2 会变，再跑一遍。

**自己改一行。** 改查名字里**任意位置**有小写 `i` 的人。`'Lin'.includes('i')` 得到真。若把名单换成对象数组，就要对 `user.name` 调用它。保留原来的追加位置，再看筛选数量与第二个名字。

::: details 核实筛选结果
三个名字都有小写 i，第二个是 Mei。输出 `3 Mei`。若仍是 Ming，检查自己有没有先切片再过滤。若只想得到其中一个对象，可以用 `find`，它不会返回数组。
:::

回到 [01.07 路由和分页](../courses/01/07.md#list)。

## 为什么有两次等待

```js
const res = await fetch(url)
const body = await res.json()
```

这是第一课的片段，`url` 在它前面已经定义。`fetch` 发出请求，立刻交回一个 **Promise**，代表以后才知道结果的操作。`await` 让这一段代码在这里等。成功就用得到的值往下走，失败就抛出异常。`try` 包住可能出错的步骤，`catch` 处理异常。

把它想成两件事。先知道「对方回了 200」，再读完「对方发来的名单」。如果对方刚发完状态就断开，第一步可以成功，第二步仍可能失败。这正是[02.01](../courses/02/01.md)要观察的两个时刻。

还想多练语法，可以选读 [MDN · JavaScript 基础](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Getting_started/Your_first_website/Adding_interactivity)。
