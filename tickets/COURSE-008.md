# COURSE-008 创建工单并处理冲突

**状态**　待前置　　**责任人**　learner　　**里程碑**　M01

**规格**　C09、T03、T07、A03、A04、A05　　**标签建议**　`owner:learner`、`type:practice`、`area:http`

## 交付行为

报修人能提交标题，从 Location 读回新工单，重复提交或非法输入时能确认数据没有被污染。

## 验收标准

- [ ] 只接受 title 作为可写字段，去除两端空白后长度为 1～80。服务生成自增字符串 id，初始状态 open，忽略客户端传入的 id 和 state。
- [ ] 在初始数据上提交「 打印机卡纸 」后返回 201。Location 指向工单 4，按该地址读回的资源与创建结果一致。
- [ ] 重复标题返回 409 和 TICKET_TITLE_EXISTS。非法 JSON 返回 400。缺失、空白或超长标题返回 422 和 VALIDATION_FAILED，字段问题定位到 title。
- [ ] 用列表验证失败不新增数据。三组基线用例在新实例中通过，再补充一个基线未覆盖的反例。

## 前置任务

[COURSE-006 独立读取工单并追踪缺失资源](./COURSE-006.md)、[COURSE-007 浏览并过滤工单列表](./COURSE-007.md)

创建后要由详情验证读回，坏请求后要由列表验证总数，两项均为直接依赖。

## 验收方法

先运行 `pnpm practice 03-create`，再运行 `pnpm practice`、`pnpm typecheck` 和 `pnpm lint`。展示创建后读回、失败前后总数和新增反例。

[返回任务总览与规格索引](./README.md)
