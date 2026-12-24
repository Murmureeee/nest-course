# COURSE-021 实现和诊断 Mini IoC

**状态**　待前置　　**责任人**　学习者　　**里程碑**　M05

**规格**　C12、T39　　**标签建议**　`owner:learner`、`type:practice`、`area:curriculum`

## 交付行为

使用过 Nest 后再按公开契约独立构建容器。

## 验收标准

- [ ] 能验证身份、有序依赖、隔离、环、缺失与失败重试。
- [ ] 保留一次最小反例和相同条件的修复结果，仅存本机。

## 前置任务

[COURSE-020 完成第四阶段独立考核](./COURSE-020.md)

## 验收方法

选择词　P39a P39b P39c P39d P39e

在根目录运行 `pnpm practice:ioc`。按[05.01 容器的契约](../docs/guide/types.md#ioc)逐项复测，完成后再回归已有行为。

[返回任务总览与规格索引](./README.md)
