# COURSE-023 独立验证任务投递

**状态**　待前置　　**责任人**　学习者　　**里程碑**　M03

**规格**　C12、T31～38　　**标签建议**　`owner:pair`、`type:assessment`、`area:curriculum`

## 交付行为

让发送函数在返回前再次投递任务，核对调用次数与失败后的重试。

## 验收标准

- [ ] 同号、异号、跨实例与原错重试分别有反例，留存静态漏项与导入诊断。
- [ ] 用同一输入复测，按五项量表独立自评。旧总分不自动折算。

## 前置任务

[COURSE-016 验证注入令牌与替换边界](./COURSE-016.md)

## 验收方法

选择词　A33 A34

运行 `pnpm practice:types` 和 `pnpm assess:types`，按[第三阶段量表](../docs/assessments/phase-03.md)自评、补练。

[返回任务总览与规格索引](./README.md)
