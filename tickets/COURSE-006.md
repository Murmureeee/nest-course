# COURSE-006 独立读取工单并追踪缺失资源

**状态**　待练习　　**责任人**　learner　　**里程碑**　M01

**规格**　C07、T03、A01、A06　　**标签建议**　`owner:learner`、`type:practice`、`area:http`

## 交付行为

报修人可按编号读取工单。编号不存在时，支持人员能根据请求 ID 追踪失败。由学习者在 01.11 的练习环境独立实现。

## 验收标准

- [ ] 读取工单 1 返回 200 和 application/json，直接得到 id 为字符串 1、标题「工位报修」、状态 open 的资源。
- [ ] 读取工单 99 返回 404 和 application/problem+json，含 type、title、status、TICKET_NOT_FOUND 及 requestId。
- [ ] X-Request-Id 非空且与问题详情一致。新的服务实例仍能重放两个场景。

## 前置任务

无先行练习。先按[工单收件箱](../docs/courses/01/11.md)准备工作区。

## 验收方法

运行 `pnpm practice 01-detail`，两项均通过。保留脱敏的成功和失败响应，说明如何用请求 ID 关联问题。

[返回任务总览与规格索引](./README.md)
