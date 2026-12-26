# 环境准备

跟着 WorkHub 学，先准备 Git、Node.js 和 pnpm 就能完成前两个阶段。到 [03.01](../nest/03/01.md) 再准备 Docker 和 PostgreSQL。

只想写脚手架？直接看 [CLI 01 的准备步骤](../nest/06/01.md)，在空目录里开课，可以跳过下面的仓库安装。

## 1. 确认本机工具

- **Git** 用 `git --version` 检查，下面用它下载课程仓库。
- **Node.js** 推荐 26，与课程 CI 一致。仓库声明的最低版本是 24.12.0。用 `node -v` 查看本机版本。
- **pnpm** 仓库指定 11.21.0。用 `pnpm -v` 核对版本。
- **编辑器与请求工具** 使用熟悉的编辑器即可。发请求时，选命令行或你常用的 Bruno、Apifox、Postman 其中一种就行。课程会在当前浏览器记住你的选择。

## 第一次读 JavaScript？ {#warmup}

已经会读数组、对象和函数的同学可以直接跳到[获取课程仓库](#get-course)。如果这是你第一次敲代码，装好 Node.js 后，先花一点力气弄明白程序是怎样处理一张工单的。

::: details 先让电脑挑出还没处理的工单
选一个空文件夹，用编辑器在里面新建 `first.mjs`，保存下面这段代码。文件名末尾是 `.mjs`，留意别多出 `.txt`。

```js
const tickets = [
  { id: 1, title: '投影仪黑屏', open: true },
  { id: 2, title: '换灯泡', open: false },
]

function show(ticket) {
  if (ticket.open) {
    console.log(ticket.id, ticket.title)
  }
}

for (const ticket of tickets) {
  show(ticket)
}
```

先读最上面几行。`const` 给一份数据起名字。方括号里按顺序放了两件东西，这就是一个**数组**。每对花括号围住一张工单，是一个**对象**。`ticket.title` 读出其中的标题。`open` 这里用 `true` 表示仍待处理，用 `false` 表示已处理。

再从最下面读。`for ... of` 每次从数组里取出一张工单，暂时叫它 `ticket`，交给 `show`。`function show(ticket)` 定义了收到一张工单后该做的事。只有 `if` 括号里的条件成立，才会走进花括号，执行 `console.log`，在终端打印内容。

先猜屏幕上会有几行。在保存文件的文件夹里打开 PowerShell，运行下面的命令。

```powershell
node first.mjs
```

只有一行 `1 投影仪黑屏`。第二张工单也传给了函数，只是判断没有通过。可以把两张的 `open` 交换一下，保存，重新运行。

**留一道小题。** 恢复最初的数据，不改任何工单，改一改 `show`，这次只打印已经处理的标题。希望看到一行 `换灯泡`，前面没有数字。提示一下，在条件前加 `!` 会把它的真假反过来。

<details>
<summary>核对函数</summary>

```js
function show(ticket) {
  if (!ticket.open) {
    console.log(ticket.title)
  }
}
```

</details>

以后在课里看到 `.ts`，就是在 JavaScript 的基础上加了给开发工具看的类型信息。先抓住「数据从哪里来，哪段代码决定结果」这两个问题，类型会在用到时再解释。
:::

<span id="_2-获取课程仓库"></span>

## 2. 获取课程仓库 {#get-course}

在准备存放项目的文件夹里打开 PowerShell。`Get-Location` 可以查看当前目录。如果已经下载过仓库，直接在 `nest-course` 根目录执行最后一行。

```powershell
git clone https://github.com/Murmureeee/nest-course.git
cd nest-course
pnpm install --frozen-lockfile
```

安装时看到 `Prisma only supports Node.js versions…`？先按[这两步判断安装结果](./handbook.md#prisma-install)，这里还用不着启动数据库。

## 3. 选择起点

**跟着课从零写**　打开 [01.01 创建工程](../nest/01/01.md)，在仓库外的空目录中搭建自己的 WorkHub。临时练习也可以按第一课的方式 B 在仓库里创建 `learning/workhub`。

```text
你的学习文件夹/
  nest-course/    # 课程仓库，pnpm workhub:dev 启动参考版
  workhub/        # 第一课方式 A 创建的工程，pnpm run start:dev 启动自己的服务
```

**先看看完成效果**　在课程仓库根目录执行 `pnpm workhub:dev`。看到启动提示后，选一种方式向服务发个请求。

<RequestTabs>

另开一个 PowerShell 窗口执行。

```powershell
curl.exe -i http://127.0.0.1:3000/health
```

<template #gui>

**GET** `http://127.0.0.1:3000/health`

新建一个 HTTP 请求，选好方法，粘贴网址，直接发送。这个请求不用填 Body。

</template>
</RequestTabs>

收到 `200 OK` 并看到 `"service":"workhub"`，就连到了阶段 01 的参考服务。切回启动窗口按 Ctrl+C 停止，给自己的工程留出端口。连不上时先看[排错手册](./handbook.md#startup)。

## 4. 查阅与自检

| 仓库根目录命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动文档站，默认地址为 `http://127.0.0.1:5173` |
| `pnpm test` | 运行参考工程和实验的自动化测试 |
| `pnpm check` | 检查整个仓库，包括文档构建与站内链接 |

准备好就可以[进入第一课](../nest/01/01.md)。
