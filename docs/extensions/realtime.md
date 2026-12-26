---
prev: false
next:
  text: 进阶 04.01 轮询、长轮询与实时通信基础
  link: /extensions/realtime/01
---

# 进阶 04　实时通信与消息推送

**同事已经把工单领走了。怎么我的页面上，那个「领取」按钮还亮着？**

你按了一下 F5，按钮没了。

这说明什么？WorkHub 早就有了正确的结果。可你刚才要是不刷新，网页怎么知道服务端发生了变化呢？

咱们拿同一张工单，把几种办法都试一遍。

## 这几课，咱们怎么学？

- [04.01 轮询、长轮询与实时通信基础](./realtime/01.md)　先自己按刷新，再让网页帮你按。
- [04.02 SSE 服务端事件推送](./realtime/02.md)　工单变了，能不能让服务器主动喊我一声？
- [04.03 WebSocket 双向通信](./realtime/03.md)　我还想沿着刚才那条连接，问一句「现在什么状态」呢？
- [04.04 连接鉴权、租户隔离与断线重连](./realtime/04.md)　切了公司、断了网，提醒还会发到哪里？
- [04.05 MQTT 发布订阅与设备接入](./realtime/05.md)　换个发消息的主角。打印机缺纸，能不能自动报修？
- [04.06 不同通信方案的选型](./realtime/06.md)　对着同一张工单，替自己的项目挑一种合适的办法。

## 开始前

从 [05 完成的 WorkHub](../roadmap/05.md) 出发，沿用领取条件、令牌和租户检查。**不用先学文件上传，也不用装 RabbitMQ。** [装好课程依赖](../guide/index.md)，打开 Docker Desktop，在仓库根目录执行。

```powershell
pnpm advanced:build
Set-Location examples/advanced
pnpm run db:up
```

想亲手点一点，在这个终端继续执行下面一行。打开它打印的 `http://127.0.0.1:15173`，请保留地址里的 `127.0.0.1`。

```powershell
pnpm run live
```

页面上的两个窗口代表同一人在 Acme 打开的两个页面。每次点「换一张工单」，都会在[选修库](../roadmap/extensions.md#lab)里新建一张。页面会为本机练习准备短期令牌，省去密码登录，工单请求仍要经过主线的守卫。

运行各课的小实验时，另开一个终端，在课程仓库根目录执行 `Set-Location examples/advanced`。**也可以直接跑课内命令，不打开页面。** 改了 TypeScript 就在第二个终端执行 `pnpm run build`，等第一个终端重新打印地址后刷新页面。结束时按 `Ctrl+C` 停掉练习页，再用 `pnpm run down` 停掉练习容器。

第五课才需要 MQTT。以前收藏的「上传截图后提醒同事」也保留了，放在[两个专题的合练](./files/05.md#joint)里。

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
