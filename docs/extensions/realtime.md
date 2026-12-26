---
prev: false
next:
  text: 进阶 04.01 轮询与长轮询
  link: /extensions/realtime/01
---

# 进阶 04　实时通信与消息推送

Lin 开了两个页面。在 A 领走一张工单，B 还显示「待领取」。数据库明明改过了，B 什么时候才会知道？

这个问题可以只用 GET 解决，也可以让服务器主动告诉 B。咱们把同一张单交给不同的连接方式，看看每种办法究竟多做了什么。

## 这次要做的事

- [04.01 轮询与长轮询](./realtime/01.md)　先自己查，再让服务器等到有变化才回答。
- [04.02 SSE 与单向推送](./realtime/02.md)　用一个 HTTP 响应接两条消息，再订阅自己的工单。
- [04.03 WebSocket 与双向通信](./realtime/03.md)　在同一条连接上既收提醒，又发查询。
- [04.04 连接鉴权、租户隔离与重连](./realtime/04.md)　让同一个人的两个窗口分属不同的公司，断线后把状态补回来。
- [04.05 MQTT 与设备接入](./realtime/05.md)　换个主角，打印机缺纸，能否自动报修？
- [04.06 通信协议选型与断线补偿](./realtime/06.md)　把两条连接接到同一次领取上，再给自己的需求挑方案。

## 开始前

从 [WorkHub 05](../roadmap/05.md) 出发，沿用令牌、团队检查与领取条件。不用先学文件上传，也不用启动 RabbitMQ。前四课共用一套看板。第五课可以单独做。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/realtime` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:realtime` 编译练习，`node dist/practice/realtime/文件名.js` 运行结果。`src/realtime` 是核对用的成品，可以先合上。

打开 Docker Desktop，启动专用的 PostgreSQL。

```powershell
pnpm run db:up
```

## 双窗口练习页

想让变化更直观，可以再打开配套页面。另开终端在 `examples/advanced` 运行。

```powershell
pnpm run live
```

用浏览器访问 `http://127.0.0.1:15173`，请保留 `127.0.0.1`。两个窗口代表同一人在 Acme 打开的两个页面。右上角是编号末八位，鼠标停在上面能看完整编号。「换一张工单」会在选修库里新建一张。页面只在本机给练习发短期令牌，业务请求仍经过主线的 Guard。

页面运行的是配套程序，和你在终端亲手写的程序各开各的工单。想试自己改过的代码，请运行课文里的 `node dist/practice/realtime/...`。练完在页面服务终端按 Ctrl+C，再用 `pnpm run down` 停止选修服务。

「上传截图后提醒同事」保留在[两个专题的合练](./files/05.md#joint)。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
