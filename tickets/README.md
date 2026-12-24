# 课程任务与验收

[生成与审校模板](./course-writing.md) · [旧版本内容去向](./reading-history.md) · [课程规格](../docs/specs/index.md) · [自学与发布约定](../docs/specs/study.md)

## 练习和考核

在自己的课程目录执行 `pnpm student:tasks` 即可离线查看。按大纲中首次具备条件的位置排列。COURSE 编号标识任务，阅读顺序看左列。直接前置只列需要先完成的练习，省略 COURSE 前缀。知识前置见[学习路线](../docs/roadmap/index.md)。

| 所在课 | 交付行为与验收方法 | 直接前置 |
| --- | --- | --- |
| 01.11 | [COURSE-006 独立读取工单并追踪缺失资源](./COURSE-006.md) | 无 |
| 01.11 | [COURSE-007 浏览并过滤工单列表](./COURSE-007.md) | 无 |
| 01.11 | [COURSE-008 创建工单并处理冲突](./COURSE-008.md) | 006、007 |
| 01.12 | [COURSE-009 完成第一阶段独立考核](./COURSE-009.md) | 008 |
| 02.05 | [COURSE-011 限制日报批处理的在途任务](./COURSE-011.md) | 无 |
| 02.08 | [COURSE-012 按公开标识下载日报](./COURSE-012.md) | 无 |
| 02.08 | [COURSE-013 让慢读和断连释放归档资源](./COURSE-013.md) | 012 |
| 02.11 | [COURSE-014 完成第二阶段独立考核](./COURSE-014.md) | 011、013 |
| 03.10 | [COURSE-015 把未知输入收窄成任务](./COURSE-015.md) | 无 |
| 03.14 | [COURSE-016 验证注入令牌与替换边界](./COURSE-016.md) | 015 |
| 03.14 | [COURSE-023 独立验证任务投递](./COURSE-023.md) | 016 |
| 04.03 | [COURSE-017 从空目录编译并启动用户工程](./COURSE-017.md) | 023 |
| 04.07 | [COURSE-018 完成用户读写与授权边界](./COURSE-018.md) | 017 |
| 04.10 | [COURSE-019 核对失败计时与公开文档](./COURSE-019.md) | 018 |
| 04.10 | [COURSE-020 完成第四阶段独立考核](./COURSE-020.md) | 019 |
| 05.01 | [COURSE-021 实现和诊断 Mini IoC](./COURSE-021.md) | 020 |
| 05.01 | [COURSE-022 完成容器专项自评](./COURSE-022.md) | 021 |

个人笔记与判断依据留在自己的目录，私有任务和看板按需[主动启用](../docs/guide/study.md)。公开 Issue 只管理课程维护，关闭状态不代表学习者通过。需要追溯已交付的维护记录时查版本历史。

练习目录说明　[工单](../exercises/phase-01/README.md) · [日报](../exercises/phase-02/README.md) · [类型与容器](../exercises/phase-03/README.md) · [用户模块](../exercises/phase-04/README.md)

## 里程碑与验收范围

里程碑用于规划。课程故事编号见[课程规格](../docs/specs/index.md)，L 系列见[独立自学](../docs/specs/study.md)。尚未开放的内容只列预期成果，不生成学习任务。

| 里程碑 | 可观察的交付或对照实验 | 对应故事 |
| --- | --- | --- |
| M00 [课程基建](../docs/specs/index.md) | 课程检查、导航、进度恢复和用户实验 | C01～C05、T01～T06、E01～E02、A01～A06 |
| M01 [后端开发基础](../docs/roadmap/01.md) | 三组工单验收、独立扩展和答辩 | C06～C10、T01～T09、A01～A06 |
| M02 [Node.js 核心原理](../docs/roadmap/02.md) | 固定输入和慢客户端，对照流式导出的内存占用和中断 | C11 |
| M03 [TypeScript 从零开始](../docs/roadmap/03.md) | 从首个 TS 程序到投递练习，定位注入失败与同号重入 | C12、E02～E03 |
| M04 [NestJS 基础](../docs/roadmap/04.md) | 从空目录启动 WorkHub，复用用户 API 的成功和失败请求 | C12、E03、E05、A01～A06、A09 |
| M05 [源码与 Mini NestJS](../docs/roadmap/05.md) | 当前先用两条路径检验容器，后续用同一契约测试比较框架 | C12、E03～E04 |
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
