---
prev: false
next: false
---

# 实时通信与文件存储 · 切了公司，怎么还在弹旧工单？

**Lin 在两个窗口里都登录了 WorkHub。一个留在 Acme，另一个刚刚切到 Nova。**

这时候有人给 Acme 的工单传来一张截图。两个窗口的登录账号一样，都要弹提醒吗？

[04.04](../nest/04/04.md) 时，每次请求都带上当前公司的编号。可这次网页和服务器之间的连接，早在切换公司之前就建立了。

## 第一步　给三个窗口分好座位

WebSocket 能让浏览器和服务器沿着同一条连接，随时给对方发消息。打开连接后，先发一条「我要订阅哪个公司」的消息。服务器验证身份和成员资格，回复 `ready`，这才算订阅成功。

在纸上给下面三个窗口各写一个数字，预测 Acme 新增一个附件后，谁会收到几条消息。

| 窗口 | 登录人 | 一开始 | 上传前 |
| --- | --- | --- | --- |
| A | Lin | Acme | 仍在 Acme |
| B | Bo | Nova | 仍在 Nova |
| C | Lin | Acme | 切到 Nova |

启动 Docker，在[装好依赖](../guide/index.md)的仓库根目录执行。这里沿用 [05 的表、令牌和租户守卫](../roadmap/extensions.md#lab)。文件交给本机的 [RustFS](https://docs.rustfs.com/en/installation/container)，它提供 S3 兼容接口。用练习库 `55407` 和对象存储 `59000`，不需要云账号。

```powershell
pnpm advanced:build
Set-Location examples/advanced
pnpm run files:up
pnpm run realtime
```

程序用 Node 客户端开出真实的 WebSocket 连接，还会生成一个很小的文本附件，练完自动清掉这个对象。先看输出中间那一行，三个数字应该是 **1、0、0**。

## 第二步　切换公司，原来的订阅怎么办？

打开 `src/realtime/gateway.ts`。这个网关是 Nest 管理的一个 Provider，借用现有的 HTTP 服务处理 `/events` 的连接升级。`sessions` 就是一张表，记录每条连接此刻订阅了谁。

```ts
this.sessions.delete(client)
const session = { ...Subscribe.parse(JSON.parse(raw)), ready: false }
this.sessions.set(client, session)
await this.authorize(session)
if (this.sessions.get(client) !== session) return
session.ready = true
```

留意第一行。收到换公司的消息，旧订阅立刻失效。即使新公司核验失败，也不能让旧公司的提醒继续往这个窗口里弹。

再看看 `await` 后面那句看似多余的判断。假设第一次核验很慢，期间 Lin 又换了一次公司。等第一次终于查完，表里保存的早就是下一次订阅了。这时只能让旧的那次停下。

::: details 展开完整网关 · 找到握手时核对来源、订阅时验令牌、推送前重查成员资格的三处代码

<<< @/../examples/advanced/src/realtime/gateway.ts
:::

本次沿用 05 的读权限，同公司成员都能看这张未删除的工单。如果你的项目还有「只有参与者能看」，发消息前也要查参与者。令牌通过连接内的消息传递，不拼在网址上。线上还要使用加密连接 `wss://`。

## 第三步　文件这么大，真要从 WebSocket 挤过去吗？

推送里只放事件类型、工单编号和附件编号。真正的文件走另一条路。

1. **申请上传。** WorkHub 先在当前租户范围查工单，生成一个新附件编号。服务端把公司、工单、附件三个编号拼成对象名。
2. **直接上传。** 对象存储像一个按名字取放文件的仓库。WorkHub 给这个名字签一张短期有效的上传凭证，也就是预签名 URL。客户端带着它直接把内容交给存储服务。
3. **回来确认。** WorkHub 用 `HeadObject` 确认对象存在并检查大小。完成后才发 `attachment.added`。
4. **需要时下载。** 客户端凭附件编号回来申请，WorkHub 再查一次当前公司和工单，才签下载链接。

```mermaid 浏览器先找 WorkHub 申请权限，再把文件直接送到对象存储。其他窗口只收到附件编号。
sequenceDiagram
  participant A as 上传者
  participant W as WorkHub
  participant S as 对象存储
  participant B as 订阅者
  A->>W: 申请上传
  W-->>A: 返回短期上传链接
  A->>S: 上传文件
  A->>W: 请求确认
  W->>S: 核对文件
  W-->>B: 通知有新附件
  B->>W: 申请下载
  W-->>B: 授权后签发下载链接
  B->>S: 取回文件
```

::: details 沿着 create → confirm → download 对照每次签发前做的检查

<<< @/../examples/advanced/src/realtime/attachments.ts
:::

::: details 对象存储只接收哪几种操作？看 PutObject、HeadObject 和 GetObject

<<< @/../examples/advanced/src/realtime/objects.ts
:::

## 踩坑体验　拿到上传地址就算成功了？

还记得运行结果的第一行吗？脚本故意在上传前就调用了一次确认。

| 动作 | 返回 | 应该怎么做 |
| --- | --- | --- |
| 文件还没到就确认 | 409 | 先上传，再确认 |
| 按签名要求带上 `If-None-Match: *` 上传 | 200 | 这个对象已经存在了 |
| 再用同一链接覆盖同名对象 | 412 | 要换文件就重新申请一个编号 |
| 回来确认原来的文件 | 200 | 这时才发出一次提醒 |

最后一行还有四个数字。Bo 在 Nova 拿着 Acme 的附件编号申请下载，**WorkHub 返回 404**。Lin 在 Acme 拿到链接，立刻下载得到 200。去掉签名直接取对象得到 403。练习把下载链接的有效期设成 2 秒，等 3.5 秒再请求原链接，**对象存储返回 403**。

这两处拒绝发生在不同的服务。尤其注意，已经签发的有效链接可以被拿到它的人使用。把它发到群里，别人就有机会绕过「申请下载」这一步。切换公司也不会自动收回旧链接。所以这里既不把链接广播出去，也不在终端打印它。

::: details 展开验收脚本 · 除了三个窗口，还检查了未许可的网页来源和 Bo 冒用 Acme 订阅

<<< @/../examples/advanced/src/realtime/run.ts
:::

## 动手小练

现在只改变 C 窗口最后的选择。

```powershell
pnpm run realtime --stay
```

三个数字变为 `1、0、1`。找出哪两个窗口收到了相同的附件编号。再运行 `pnpm run realtime` 恢复原场景。练完用 `pnpm run down` 停止选修服务。

这次文件真实上传，附件清单暂存在单进程的 `Map` 中。重启后清单会丢。上线前需要落库，处理未完成上传、容量限制、内容检查和断线后的补查。还要给网页直传单独配置存储端的跨域策略，本实验使用 Node 客户端。

可以继续读 [AWS 对预签名 URL 的说明](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)和 [OWASP 的 WebSocket 安全建议](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)。

---

[回到五个选修专题](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
