---
prev: false
next: false
---

# 进阶实战 · 给 WorkHub 加点本领

**学到 [05.11](../nest/05/11.md)，你已经能交付 WorkHub 了。** 下面 6 个专题、28 课都已开放。今天遇到了什么问题，就从那个问题开始。选修之间不用按顺序学。

| 你想解决什么问题？ | 可以从这里开始 | 课数 |
| --- | --- | ---: |
| 每次加一个通知渠道，都要改一遍分发代码吗？ | [01 NestJS 高级特性](../extensions/nest.md) | 3 |
| 网页要求先审批，为什么脚本还能直接领？ | [02 企业架构与设计模式](../extensions/architecture.md) | 4 |
| 工单领到了，通知没发出去，怎么补回来？ | [03 微服务与分布式系统](../extensions/distributed.md) | 5 |
| 同事领了工单，我的页面怎么还没变？ | [04 实时通信与消息推送](../extensions/realtime.md) | 6 |
| 怎么给工单加截图，传一半断网了怎么办？ | [05 文件上传与对象存储](../extensions/files.md) | 5 |
| 列表偶尔很慢，到底慢在哪儿？ | [06 性能调优与可观测性](../extensions/performance.md) | 5 |

想换一个项目，从空目录写自己的命令行工具，可以直接去[独立实战项目 · 自建脚手架 CLI](./06.md)。

## 学到哪儿就算学会了？

### 01　NestJS 高级特性 {#nest}

从[自定义 Provider](../nest/02/01.md) 和[动态模块](../nest/02/02.md)接着走。给渠道加标记，让 Nest 找出它们，再决定启用哪些。能自己[加一个备用收件箱](../extensions/nest/03.md)，不动分发逻辑。关掉它收不到消息，重名时能找到冲突的两个类。

### 02　企业架构与设计模式 {#architecture}

还记得[两个人同时抢工单](../nest/03/10.md)吗？这次先让网页和脚本遵守同一套审批规则，再把通知的显示方式单独换掉。关掉数据库能测试规则，接回 Prisma 能[让两个人真抢一次](../extensions/architecture/04.md)，保存的领取人和通知里的人要对得上。

### 03　微服务与分布式系统 {#distributed}

从 [05.07 的通知任务](../nest/05/07.md)出发，先试着让一条 HTTP 请求超时，再去看 RabbitMQ 的两次确认。拿一个事件编号追到底，队列停了能补发，消息[收到两次](../extensions/distributed/05.md)也只留一条站内通知。

### 04　实时通信与消息推送 {#realtime}

在[两个窗口里试一试](../extensions/realtime/01.md)，从普通轮询、长轮询走到 SSE 和 WebSocket。接着切换公司、断线重连，再用 MQTT 接一台模拟打印机。最后能说清楚[工单列表、在线聊天和设备告警各用什么](../extensions/realtime/06.md)。

### 05　文件上传与对象存储 {#files}

从[上传一个小文件](../extensions/files/01.md)开始，给工单申请临时上传和下载链接，带着附件编号跨公司访问，最后完成一次断点续传。学过实时通信，还可以选做[上传后通知同事](../extensions/files/05.md#joint)。两个专题可以分开完成。

### 06　性能调优与可观测性 {#performance}

从[一组延迟数据](../extensions/performance/01.md)学会看 P95。用 k6 发一批请求，只调连接上限再测一次。顺着 OpenTelemetry 追踪找到排队耗时，再去 [Grafana](../extensions/performance/05.md) 看一批请求里的成功数和被拒绝次数。

## 练习环境怎么选？ {#lab}

[安装好仓库依赖](../guide/index.md)，在课程仓库根目录开一个终端。每个专题都从同一份 [WorkHub 05](./05.md) 完成版出发。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

第一条命令先编译阶段 05，再编译选修工程。以后改动选修的 `.ts` 文件，在 `examples/advanced` 里执行 `pnpm run build` 即可。每课的起点在专题首页，按课内提示修改、验证。想换一道练习，先还原刚才自己做的小改动。

**不用一次开齐所有服务。** 用到哪一项再开 Docker Desktop，按课内提示执行。

| 什么时候需要 | 在 `examples/advanced` 执行 | 本机端口 |
| --- | --- | --- |
| 审批实测、工单状态、压测 | `pnpm run db:up` | PostgreSQL `55407` |
| 可靠投递 | `pnpm run queue:up` | PostgreSQL、RabbitMQ `55672` |
| 打印机报修 | `pnpm run mqtt:up` | PostgreSQL、Mosquitto `51883` |
| 附件存储 | `pnpm run files:up` | PostgreSQL、RustFS `59000` |
| 最后一课的监控面板 | `pnpm run monitor:up` | PostgreSQL、Prometheus `59090`、Grafana `53000` |

浏览器练习页用 `15173`，小文件接口用 `15174`，监控练习的指标地址用 `59464`。其余脚本会自己启动、关闭临时服务。练完在这个目录执行 `pnpm run down`，停止选修容器，保留练习库。账号和配置只供本机练习。

::: details 它和我自己写的 WorkHub 有什么关系？

看 `examples/advanced/compose.yaml`。首次启动专用空库时，PostgreSQL 执行阶段 05 的两份迁移，再写入练习数据。`acme` 和 `nova` 用来验证公司隔离，`desk` 用来审批和设备报修，`bench` 有 5,000 张固定工单。练习用 `workhub_app` 连接，不读取你自己工程的数据库连接串。

用到 WorkHub 的实验由 `src/lab.ts` 搭好环境。只挂当前专题的路由，借用 05 的配置、Prisma、令牌、租户上下文、三个守卫、异常处理和请求编号。脚本给预置账号签发短期令牌，略过密码登录。单独练一个知识点的小程序会在课里说明。

<<< @/../examples/advanced/src/lab.ts
:::

---

[回到学习路线](./index.md) · [查看 WorkHub 项目蓝图](../specs/workhub.md)
