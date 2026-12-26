---
prev: false
next:
  text: 进阶 02.01 多入口共享业务规则
  link: /extensions/architecture/01
---

# 进阶 02　业务规则与依赖反转

**「以后换打印机的工单，主管点过同意，客服才能领。」**

你打开 [WorkHub 的领取接口](../nest/03/13.md)，正打算补个 `if`。Bo 又问了一句，「那我从批量处理脚本里领呢？」

这就有点意思了。一个按钮变成了两个入口，同样的判断，到底该写几遍？

## 这次要做的事

- [02.01 多入口共享业务规则](./architecture/01.md)　挑一张能暴露分歧的工单，给网页和脚本写同一个判断。
- [02.02 审批状态与领域模型](./architecture/02.md)　分清打算做的动作和允许保存的变化，写测试拦住事后补批。
- [02.03 策略模式与通知展示](./architecture/03.md)　把工位和大厅的通知交给同一块屏幕。可以先跳过这一课。
- [02.04 存储接口与依赖反转](./architecture/04.md)　让保存失败一次，再接回数据库，请 Lin 和 Bo 同时来领。

## 开始前

接着 [WorkHub 阶段 05](../roadmap/05.md) 做一个独立版本。设备服务台 `desk` 的每张单都得审批。Lin 是负责人，Bo 是客服。你在主线写好的领取接口继续保留。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/architecture` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:architecture` 编译练习，`node dist/practice/architecture/文件名.js` 运行结果。`src/architecture` 是核对用的成品，可以先合上。

前三课只用 Node.js。最后才启动选修专用的 PostgreSQL。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
