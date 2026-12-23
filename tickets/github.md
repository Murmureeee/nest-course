# GitHub 任务与里程碑

[返回首期任务](./README.md) · [完整课程规格](../docs/specs/index.md) · [学习路线](../docs/roadmap/index.md)

## 首期发布范围

[Murmureeee/nest-course](https://github.com/Murmureeee/nest-course) 是公开仓库。教材与任务定义以 main 为基线，个人练习在 study 完成。公开 [Issues](https://github.com/Murmureeee/nest-course/issues) 只记录任务进展和脱敏验收结论。不要提交个人成绩、私人笔记、凭据或未经脱敏的请求与日志。

- [里程碑](https://github.com/Murmureeee/nest-course/milestones)按阶段启用。首期为 [M01 后端开发基础](https://github.com/Murmureeee/nest-course/milestone/1)，不设固定截止日期。M00 和 COURSE-001～005 的既有交付保留在任务文档中。
- [标签](https://github.com/Murmureeee/nest-course/labels)分别标记责任人、任务类型和技术领域。首批只使用下列六个标签。
- Issue 标题保留课程编号。正文包含用户行为、验收清单、验证方法以及固定版本的规格与任务链接。新增任务前按编号检查已打开和已关闭的 Issue，避免重复创建。
- 前置任务使用 GitHub 的[原生阻塞关系](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies)。003 与 005 已交付，不另建占位 Issue。下表只列需要在 GitHub 跟踪的依赖。

| 课程编号与 Issue | 初始状态 | GitHub 前置任务 | 使用标签 |
| --- | --- | --- | --- |
| [006 读取工单](https://github.com/Murmureeee/nest-course/issues/2) | 可开始 | 无 | `owner:learner`、`type:practice`、`area:http` |
| [007 过滤分页](https://github.com/Murmureeee/nest-course/issues/3) | 可开始 | 无 | `owner:learner`、`type:practice`、`area:http` |
| [008 创建与冲突](https://github.com/Murmureeee/nest-course/issues/4) | 等待前置 | [#2](https://github.com/Murmureeee/nest-course/issues/2) 和 [#3](https://github.com/Murmureeee/nest-course/issues/3) | `owner:learner`、`type:practice`、`area:http` |
| [009 阶段考核](https://github.com/Murmureeee/nest-course/issues/5) | 等待前置 | [#4](https://github.com/Murmureeee/nest-course/issues/4) | `owner:pair`、`type:assessment`、`area:curriculum` |

## 标签与看板

| 首批标签 | 建议说明 |
| --- | --- |
| `owner:learner` | 学习者独立编码，导师按需提示 |
| `owner:pair` | 学习者提交证据，导师复核并给出反馈 |
| `type:practice` | 通过公开行为验收的独立练习 |
| `type:assessment` | 结合新需求、排错、答辩的阶段考核 |
| `area:http` | HTTP 资源、分页、请求与错误契约 |
| `area:curriculum` | 教材、学习成果与考核 |

后续课程维护可按需启用 `owner:agent`、`type:foundation`、`type:lab`、`type:lesson`、`area:tooling`、`area:site` 和 `area:progress`。`ready-for-agent` 只用于已授权交给代理、且前置已满足的开放任务。首批四项由学习者或师生共同负责，不加该标签。角色标签不自动指派账号。

**首期暂不启用 Projects。** 仓库公开后，看板仍可独立设为私有。可见性设置见 [GitHub 说明](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-visibility-of-your-projects)。根据 [GitHub Projects API 授权说明](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects?tool=curl)，使用 OAuth 令牌或经典个人访问令牌时，读看板需要 `read:project`，创建或修改需要 `project` 和对应资源权限。授权可用后先查仓库关联项目与拟使用的所有者范围。只在确认目标与可见性后复用或创建私有看板，避免同名重复。未启用看板时，Issue、里程碑和依赖关系已足以跟踪首期。

若启用看板，建议按「等待前置、可开始、进行中、待验收、已完成」分列。按里程碑和责任标签筛选。只加入已发布 Issue，保留已有字段和视图，解除依赖后再调整状态。不得凭课程自检、参考答案或阅读进度自动关闭学习任务。

## 里程碑与后续范围

下表对应课程的全部 73 条用户故事。每行列出首个可展示的成果与相关故事，阶段目标和完整章节见链接。阶段 02～16 与毕业项目仍为规划，进入相应阶段前再拆成一次可独立验收的任务。下表不批量生成 Issue。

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
