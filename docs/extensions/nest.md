---
prev: false
next:
  text: 进阶 01.01 自定义装饰器与元数据
  link: /extensions/nest/01
---

# 进阶 01　NestJS 高级特性

**Bo 想给自己留一份领取通知。咱们试试，能不能让他自己加，连分发通知的那几行代码都不用碰。**

还记得 [05.07 的 Worker](../nest/05/07.md) 吗？每处理完一条消息，终端里就多一行日志。

Bo 正在写自动化测试。总不能每跑一次测试，就让他坐在电脑前，数一数屏幕上出现了几次 `T-42` 吧？

他的要求很简单。打印照旧，顺手往数组里也放一份。测试结束的时候，看看数组里有几条就行了。

## 这几课，咱们怎么学？

- [01.01 自定义装饰器与元数据](./nest/01.md)　先写一个小小的收件箱，给它取个名字。
- [01.02 DiscoveryService 自动发现](./nest/02.md)　类上都写着名字了，Nest 怎么还找不到它？
- [01.03 可配置模块与插件化设计](./nest/03.md)　试着再加一个收件箱。哪些渠道要启用，这次由你来定。

## 开始前

用 [05 的 WorkHub](../roadmap/05.md) 里 `ClaimNotices.enqueue` 的消息类型，练习 Worker 拿到消息之后的处理。这里直接送进来一条测试消息，无需启动数据库和队列。

课程仓库[装好依赖](../guide/index.md)后，在根目录开一个终端。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

接下来的三课都用这个终端。示例放在 `src/nest`，改过 `.ts` 文件，先执行 `pnpm run build` 再试。想核对效果，最后一次运行应该能让两个收件箱各收到一条，关掉它们又能一起回到零。

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
