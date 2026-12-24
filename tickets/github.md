# GitHub 任务与里程碑

[返回课程任务](./README.md) · [完整课程规格](../docs/specs/index.md) · [学习路线](../docs/roadmap/index.md)

## 公共课程与个人任务

[公共仓库](https://github.com/Murmureeee/nest-course) 的 main 分发教材与任务模板。[公开 Issues](https://github.com/Murmureeee/nest-course/issues) 用于勘误、改进建议和维护。只有管理员发布官方课程，个人进度留在各自副本。早期公开的 [M01](https://github.com/Murmureeee/nest-course/milestone/1) 和 [#2](https://github.com/Murmureeee/nest-course/issues/2)、[#3](https://github.com/Murmureeee/nest-course/issues/3)、[#4](https://github.com/Murmureeee/nest-course/issues/4)、[#5](https://github.com/Murmureeee/nest-course/issues/5) 保留为历史。因迁移而关闭与学习成绩无关。

本机用 `pnpm student:tasks` 查看模板。需要在个人私有仓库跟踪时，按[可选设置](../docs/guide/study.md)执行 `pnpm student:tasks --github`。按 COURSE 编号匹配开放及关闭任务。M00 和 001～005 保留原交付记录，M02 的 010 是课程建设任务。

| 任务模板 | 初始状态 | 直接阻塞 | 个人标签 |
| --- | --- | --- | --- |
| [006 读取工单](./COURSE-006.md) | 可开始 | 无 | owner:learner、type:practice、area:http |
| [007 过滤分页](./COURSE-007.md) | 可开始 | 无 | owner:learner、type:practice、area:http |
| [008 创建与冲突](./COURSE-008.md) | 等待前置 | 006、007 | owner:learner、type:practice、area:http |
| [009 阶段考核](./COURSE-009.md) | 等待前置 | 008 | owner:pair、type:assessment、area:curriculum |
| [011 日报批处理](./COURSE-011.md) | 可开始 | 无 | owner:learner、type:practice、area:node |
| [012 日报下载](./COURSE-012.md) | 可开始 | 无 | owner:learner、type:practice、area:node |
| [013 背压和取消](./COURSE-013.md) | 等待前置 | 012 | owner:learner、type:practice、area:node |
| [014 第二阶段考核](./COURSE-014.md) | 等待前置 | 011、013 | owner:pair、type:assessment、area:curriculum |
| [015 把未知输入收窄成任务](./COURSE-015.md) | 可开始 | 无 | owner:learner、type:practice、area:curriculum |
| [016 验证注入令牌与替换边界](./COURSE-016.md) | 等待前置 | 015 | owner:learner、type:practice、area:curriculum |
| [017 从空目录编译并启动用户工程](./COURSE-017.md) | 等待前置 | 016 | owner:learner、type:practice、area:http |
| [018 完成用户读写与授权边界](./COURSE-018.md) | 等待前置 | 017 | owner:learner、type:practice、area:http |
| [019 核对失败计时与公开文档](./COURSE-019.md) | 等待前置 | 018 | owner:learner、type:practice、area:http |
| [020 完成第四阶段独立考核](./COURSE-020.md) | 等待前置 | 019 | owner:pair、type:assessment、area:curriculum |
| [021 实现和诊断 Mini IoC](./COURSE-021.md) | 等待前置 | 020 | owner:learner、type:practice、area:curriculum |
| [022 完成第三阶段独立考核](./COURSE-022.md) | 等待前置 | 021 | owner:pair、type:assessment、area:curriculum |

owner:pair 沿用已有标签，表示可在自评后邀请同伴或导师复核。任务均可独立完成。个人 Issue 号由平台分配，四期共十三条[原生阻塞关系](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies)指向同一私有库内的前置任务。请勿将个人成绩、笔记、凭据或未经脱敏的请求与日志贴到 GitHub。

## 可选看板

`pnpm student:tasks --project` 会准备私有任务和个人看板。看板独立于学习档案，状态由本人按事实更新。前置解除后将「等待前置」改成「可开始」，实际动手才改成「进行中」。自测后进入「待验收」，按清单自评和复测通过再移到「已完成」。

- 学习看板按状态分列。本周计划看今天至未来第六天的开放任务。课程路线图按里程碑分组。待验收任务收集需要自评或复核的工作。
- Priority、Difficulty、Estimated Hours 用于计划。Actual Hours、Start Date、Target Date 由学习者填写。M01 四项合计 4.5 小时，M02 四项合计 8 小时，仅含实战和考核。
- 首次配置需要对应的 [Projects 权限](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects?tool=curl)。可见性独立于课程库，使用[私有看板](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-visibility-of-your-projects)。无权限时继续本机学习或仅用私有 Issues。

## 里程碑与后续范围

下表对应原有 73 条课程故事。新增的 L01～L06 见[独立自学与发布](./independent-study.md)。每行列出首个可展示的成果与相关故事，阶段目标和完整章节见链接。阶段 05～16 与毕业项目仍为规划，进入相应阶段前再拆成一次可独立验收的任务。下表不批量生成 Issue。

| 里程碑 | 可观察的交付或对照实验 | 对应故事 |
| --- | --- | --- |
| M00 [课程基建](../docs/specs/index.md) | 课程检查、导航、进度恢复和用户实验 | C01～C05、T01～T06、E01～E02、A01～A06 |
| M01 [后端开发基础](../docs/roadmap/01.md) | 12 课、三组工单验收、独立扩展和答辩 | C06～C10、T01～T09、A01～A06 |
| M02 [Node.js 核心原理](../docs/roadmap/02.md) | 固定输入和慢客户端，对照流式导出的内存占用和中断 | C11 |
| M03 [TypeScript 与元编程](../docs/roadmap/03.md) | 替换日志依赖，定位令牌丢失与循环依赖 | C12、E02～E03 |
| M04 [NestJS 基础](../docs/roadmap/04.md) | 从空目录启动 WorkHub，复用用户 API 的成功和失败请求 | C12、E03、E05、A01～A06、A09 |
| M05 [源码与 Mini NestJS](../docs/roadmap/05.md) | 同一契约测试分别运行在官方和自建框架上 | C12、E03～E04 |
| M06 [PostgreSQL](../docs/roadmap/06.md) | 用约束阻止跨租户关联，双会话竞争同一工单 | C13、E06、W02、W07 |
| M07 [Prisma](../docs/roadmap/07.md) | 从内存迁移到数据库，空库和旧数据上复测 | C13、E04、E06 |
| M08 [企业架构](../docs/roadmap/08.md) | 请求 ID 追踪、配置失败与公开契约兼容 | C17、E04～E07、A06、A09 |
| M09 [认证与多租户](../docs/roadmap/09.md) | 双企业身份切换、拒绝越权与并发邀请 | C14、E08、A07～A08、W01～W05、W11 |
| M10 [企业协作与工单](../docs/roadmap/10.md) | 管理端串联提交、领取、审批、附件与通知 | C14、W06～W13、W16 |
| M11 [Redis 与异步任务](../docs/roadmap/11.md) | 慢查询缓存对照、提醒去重、任务恢复 | C15、W09、W13、W16～W17 |
| M12 [订单与一致性](../docs/roadmap/12.md) | 重放回调、核对权益、到期降级与补偿 | C15、W14～W15 |
| M13 [测试与观测](../docs/roadmap/13.md) | 复现请求延迟，用 P95 和追踪验证修复 | C16、E07～E09、W17 |
| M14 [部署与恢复](../docs/roadmap/14.md) | 模拟新版本未就绪，演练回退与恢复 | C16、E09、W17 |
| M15 [领域与服务](../docs/roadmap/15.md) | 比较订单领域重构与通知拆分前后的失效行为 | C17、E04、W13～W15、W17 |
| M16 [CLI 工具链](../docs/roadmap/16.md) | 在独立小工具验证参数、冲突、打包与退出行为 | C18、S04～S06、S10 的前置能力 |
| M17 [毕业实践](../docs/roadmap/graduation.md) | 从本地包生成三类后端，独立交付陌生业务并答辩 | C18、S01～S11 |

里程碑编号表示课程安排。知识前置以[学习路线](../docs/roadmap/index.md)为准，Issue 仅连接实际阻塞交付的直接依赖。
