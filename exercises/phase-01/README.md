# 练习 · 工单收件箱

从仓库根目录运行 `node exercises/phase-01/start.ts`，新终端发请求。修改 `starter/tickets.ts`，保留 createTicketServer 工厂。初始 501 与测试失败是留给学习者的起点。三轮都只通过公开 HTTP 判断行为，测试使用随机回环端口。

1. `pnpm practice 01-detail` 读取 /api/v1/tickets/1 的工单。99 不存在，返回 404、TICKET_NOT_FOUND、type、title、requestId 与匹配的 X-Request-Id。
2. `pnpm practice 02-page` 集合路径接受可选 state=open 或 closed。先过滤再按种子顺序分页。page 从 1 起，pageSize 默认 20，最大 100。正整数只允许十进制数字，不准重复。非法状态或分页返回 400。空页照常返回 totals。
3. `pnpm practice 03-create` 提交 JSON，title 去空白后长度 1～80，仅接收 title。id 自增字符串，state 固定 open。创建 201 + Location 可读回。非法 JSON 为 400，字段错误 422，重复标题 409 TICKET_TITLE_EXISTS。失败不能改变数据。

运行 `pnpm practice` 回归三组。按需依次打开[问题拆分](./hints/01.md)、[可用 API](./hints/02.md)、[执行顺序](./hints/03.md)。完成后进入[阶段考核](../../docs/assessments/phase-01.md)，另跑 `pnpm assess` 检查搜索，最后展开量表自评。两条命令都不写学习进度。
