---
prev: false
next:
  text: 进阶 02.01 业务复杂后如何拆分代码
  link: /extensions/architecture/01
---

# 进阶 02　企业架构与设计模式

**「以后换打印机的工单，主管点过同意，客服才能领。」**

你打开 [WorkHub 的领取接口](../nest/03/10.md)，正打算补个 `if`。Bo 又问了一句，「那我从批量处理脚本里领呢？」

这就有点意思了。一个按钮变成了两个入口，同样的判断，到底该写几遍？

## 这几课，咱们怎么学？

- [02.01 业务复杂后如何拆分代码](./architecture/01.md)　亲手领一张还没批的工单。换个入口，结果居然变了。
- [02.02 领域模型与业务规则](./architecture/02.md)　拿两张小纸条，把能不能领这件事写清楚。
- [02.03 常用设计模式实战](./architecture/03.md)　同一条领取通知，工位和大厅各有各的显示方式。
- [02.04 六边形架构与依赖反转](./architecture/04.md)　先拿掉数据库测试，再请 Lin 和 Bo 真的抢一次。

## 开始前

用 [WorkHub 阶段 05](../roadmap/05.md) 的完成版，给设备服务台 `desk` 单独加一条规则。这里的工单都要审批，Lin 是负责人，Bo 是客服。之前的领取入口不会跟着改。

[装好依赖](../guide/index.md)后，在课程仓库根目录执行。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

前三课在本地就能跑。最后一课才需要 Docker Desktop 里的 PostgreSQL。学完回来看看，能否只改一处让两个入口遵守同一条规则？两个人抢的时候，数据库里又会留下谁的名字？

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
