---
prev: false
next:
  text: 进阶 01.01 装饰器与类元数据
  link: /extensions/nest/01
---

# 进阶 01　NestJS 插件与自动发现

还记得 [05.07 的 Worker](../nest/05/07.md) 吗？每处理完一条领取消息，终端里就多一行日志。

Bo 想给它写测试。总不能每跑一次测试，就让他坐在电脑前，数一数屏幕上出现了几次 `T-42` 吧？

打印照旧，往数组里也放一份就行了。测试结束看看数组。现在再加一个条件，打印和收件箱可以分别开关，以后再加新渠道，分发的代码也不用跟着改。

## 这次要做的事

- [01.01 装饰器与类元数据](./nest/01.md)　给一个空类写上名字，试着在创建对象之前读出来。
- [01.02 DiscoveryService 与渠道发现](./nest/02.md)　把「有没有标记」和「有没有登记」分开验证。
- [01.03 动态模块与通知分发](./nest/03.md)　让两个收件箱各自开关，再用一条真的领取任务检查分发。

## 开始前

前两课用到 [Provider](../nest/02/02.md) 和 [元数据](../nest/02/09.md)。第三课会再用到 [动态模块](../nest/02/05.md)。最初只需要 Node 和 Nest，接入 WorkHub 时才会用到 Docker。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/nest` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:nest` 编译练习，`node dist/practice/nest/文件名.js` 运行结果。`src/nest` 是核对用的成品，可以先合上。

练习场在 [05 的完成版](../roadmap/05.md) 上增加一个独立的消费者，只向选修库写入数据。你的 WorkHub 和它的队列可以保持原样。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
