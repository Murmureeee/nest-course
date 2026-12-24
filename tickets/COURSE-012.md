# COURSE-012 按公开标识下载日报

**状态**　待练习　　**责任人**　learner　　**里程碑**　M02

**规格**　N06～N08、A06、T03　　**标签建议**　`owner:learner`、`type:practice`、`area:node`

## 交付行为

学习者以新的归档服务提供单个固定日报的流式下载。

## 验收标准

- [ ] GET /api/v1/archives/daily 返回 200、text/csv 和请求 ID，字节不变、首块可提前读。
- [ ] 未知路径与越界输入返回 404，方法错误返回 405 和 Allow。问题详情符合契约，拒绝时不打开归档。
- [ ] 打开失败返回安全的 500，不能泄露路径。

## 前置任务

[COURSE-010 交付 Node.js 十一课和独立实验](./COURSE-010.md)

## 验收方法

运行 `pnpm practice:node 02-download`。保留首块到达和最后一块放行的先后证据，再对照错误码与请求 ID。

[返回任务总览与规格索引](./README.md)
