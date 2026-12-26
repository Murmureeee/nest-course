---
prev: false
next:
  text: 进阶 06.01 性能指标与瓶颈分析
  link: /extensions/performance/01
---

# 进阶 06　性能调优与可观测性

**一个人刷新工单列表，二十多毫秒。八个同事一起刷，怎么就快到两百毫秒了？**

Bo 已经把[查询计划](../nest/03/02.md)翻了出来，索引还在。他正考虑换台机器。

先别急。假如办公室只有一把钥匙，八个人排着队拿。最后一个人说「花了两百毫秒」，这里面有多少时间真正在用那把钥匙呢？

## 这几课，咱们怎么学？

- [06.01 性能指标与瓶颈分析](./performance/01.md)　平均都是 40 毫秒，为什么有人偏偏等了两秒？
- [06.02 k6 压力测试](./performance/02.md)　请 8 个虚拟用户来刷工单，先确认大家都拿到了正确的结果。
- [06.03 数据库与连接池调优](./performance/03.md)　只改一个数字，看看排队的时间有没有变化。
- [06.04 OpenTelemetry 链路追踪](./performance/04.md)　找到一条慢请求，看看时间花在了哪一步。
- [06.05 Prometheus 与 Grafana 监控](./performance/05.md)　按一次回车，看着两组数字在仪表盘上变。

## 开始前

[WorkHub 05](../roadmap/05.md) 已经能用请求编号查日志。咱们接着给同一个列表接口量量时间。用的是[单独的练习库](../roadmap/extensions.md#lab)，脚本只测自己在本机临时开的服务。

在[装好依赖](../guide/index.md)的仓库根目录执行。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

第一课只算几组数。第二课起需要 Docker Desktop，最后一课才打开监控服务。学完请拿出前后两次测量结果和一条请求的追踪记录，告诉 Bo 这回该先查哪里。

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
