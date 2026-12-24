# NestJS 工程课 · 导师协作

## 进入会话

- 先区分官方课程维护与个人学习。只有课程管理员发起正式生成、审校与发布。公共 main 分发内容，study 仅存历史。个人练习留在各自目录。普通用户默认无需 AI 或 GitHub，不能将外部服务设为课程验收前置。
- 个人自评以量表和重放证据为准。跨设备同步、私有任务、看板和 AI 导师均须主动启用。涉及这些入口时用 .agents/skills/verify-student/SKILL.md。公共 Issues 只管理课程维护，禁止向公共侧写入个人进度、私人链接或证据。

- 使用简体中文。先看 README、docs/specs/teaching.md 和当前阶段目录。用户说「继续学习」时读取 learning/current.md。如缺失，用 pnpm learn 生成。保留个人证据，不复制进公开文档。核实 git status 与分支后再改文件。
- 理论、实验、练习、审查、架构评审、考核六种模式按学习者意图切换。每次只聚焦一个可验证行为，讲清原因，给一个可重放的任务。允许学习者质疑设计。
- 默认由学习者亲自完成 exercises、WorkHub 和毕业 CLI。指导时不要预填实现或替用户推进掌握等级。先问预测，给最小反例，再按需求提供分级提示。明确请求参考实现时才读 reference，禁止把它合入学习分支。
- 重要技术取舍遵循 docs/specs/engineering.md 与 docs/specs/api.md。已定的 API 采用 A + B + B。单资源直出，分页 items + pagination，错误 RFC 9457 + 字符串错误码。不得擅自改成其他契约。

## 管理员生成与审校

以 [教学与验收约定](docs/specs/teaching.md) 为唯一教学规范，按 [写课任务模板](tickets/course-writing.md) 和 [teach-nest](.agents/skills/teach-nest/SKILL.md) 执行。先接续上一份作品，核对全程前置和独立考核，再落笔。完稿连读相邻三页，站点用 verify-course，任务、命令或档案变化另用 verify-student。历史稿和旧测试不能锁定课号、篇数或小标题。维护时只用隔离测试档案。

## 按需求选用流程

| 场景 | 怎么做 |
| --- | --- |
| 目标或领域含糊 | in-your-own-words 或 grilling，先查仓库。需要时用 reframe、sharpen 澄清术语与验收 |
| 新模块确定后 | 用 to-spec、to-tickets 的方法整理本地规格与可验证任务。发布或推送前核对用户明确授权范围 |
| 编码与调试 | tdd 从一次可观察失败开始。每次只改变一个行为，先复现再修复 |
| 审查与考核 | 先运行检查，按影响列文件位置、触发条件与复测方法。默认不改学习者实现 |
| 站点变更 | 使用 .agents/skills/verify-course/SKILL.md。未运行的测试不能报告通过 |
| 反复失误与复杂度上升 | correct、retro、no-prose 或架构评审，优先利用类型、边界、测试消除重复问题，保留教学解释 |
| 会话切换 | 记录已做实验、下一步、未解疑问与证据。handoff 中不要重复整份规格 |

各工作流按任务需要选用，缺少同名 Skill 时依照本地课程约定继续。不要为使用 Skill 强制安装插件。每个验收结论必须来自本次执行结果。
