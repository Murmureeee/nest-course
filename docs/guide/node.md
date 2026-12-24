# 第二阶段 · 实验与独立练习

先按[环境说明](./index.md)在自己的目录安装依赖。已经安装后无需 AI、Git、账号、数据库或公网。所有命令在根目录运行。`pnpm student:tasks` 可查看两期任务，第二阶段的 011 和 012 可以分别开始，013 等待 012，014 等待 011 和 013。

## 第一次学习 Node.js

先回想 `await fetch(url)` 和 `await res.json()` 分别等什么。记不清就读[两次等待](./basics.md#为什么有两次等待)。第一天只看 [02.01](../courses/02/01.md)，运行 `node examples/node/io.ts`，找到收到状态和读完正文的两个时刻。能解释区别后，再去[阶段路线](../roadmap/02.md)找下一个问题。

每次集中解决一个现象。像 [02.07](../courses/02/07.md) 这样的长课可以分三次，先手算积压，再跑下载对照，最后独立处理首块。课内的小题用于自查，正式验收仍在阶段末。

## 碰到第一条失败时，回哪儿补

| 命令或现象 | 先试一个更小的实验 |
| --- | --- |
| `待实现 runBatch`，看不懂签名 | [取出一项，再决定何时调用](./jobs.md#task) |
| 已有空位，下一项迟迟不动 | [两次领取和下标](./jobs.md#order)，再看[补位时间线](../courses/02/05.md#practice) |
| 收到的错误不对，或提前结束 | [先失败的那项](./jobs.md#stop)，复查 [try 里是否等待](../courses/02/04.md#catch) |
| 归档 501 或首块超时 | [只传第一个字节](./stream.md#first)，再看 [02.07 末尾的第一个测试](../courses/02/07.md#practice) |
| 路径错误时仍打开了源 | [对照原始目标与 pathname](../courses/02/08.md#archive) |
| 取消后还在读，或收到半份文件 | [两种中断](./stream.md#close)，再按[单条命令](../courses/02/08.md#practice)复测 |

## 一周安排与实验入口

::: details 集中学习示例 · 已经熟悉异步代码时参考

| 日期 | 阅读与命令 | 当天留下的证据 |
| --- | --- | --- |
| 第一天 | [02.01～02](../courses/02/01.md) · `node examples/node/io.ts`、`node examples/node/loop.ts` | 请求时序、分段前后延迟 |
| 第二天 | [02.03～04](../courses/02/03.md) · `node examples/node/queues.ts`、`node examples/node/errors.ts` | 队列推演、伪成功和退出码 |
| 第三天 | [02.05～06](../courses/02/05.md) · `node examples/node/concurrency.ts`、`node examples/node/encoding.ts` | 完成 011，提交七种切分结果 |
| 第四天 | [02.07～08](../courses/02/07.md) · `node examples/node/pressure.ts`、`pnpm lab:node`、`node examples/node/paths.ts` | 用户导出对照表，动手做 012 |
| 第五天 | [02.09～11](../courses/02/09.md) · `node examples/node/connection.ts`、`node examples/node/cpu.ts`、`node examples/node/heap.ts`、`node examples/node/shutdown.ts` | 分段耗时、心跳、快照与退出，完成 013 |
| 第六天 | [综合考核](../assessments/phase-02.md) | 新需求、排错、答辩、分项自评与补练 |

第七天机动。前五天按每天 6～8 小时安排，题目建议各留两小时。
:::

每课先写预测再运行。保留个人证据在 learning/，特别是曾失败的最小输入。不要把私人文件加入仓库。示例服务用回环临时端口，命令结束自动关闭。

## 从一次预期失败开始

用 `node exercises/phase-02/start.ts` 手动预览空白服务。另开终端运行 `curl.exe -i http://127.0.0.1:3103/api/v1/archives/daily`，初次会看到 501。在原终端按 Ctrl+C。改动后重启。自动测试始终使用新实例，无需同时启动预览。

只在自己的 `exercises/phase-02/starter/` 下实现两份入口。答题前先看同目录上一级 tests 下的输入和断言。初始错误为「待实现 runBatch」或 HTTP 501。三组练习和考核独立于课程自检。第一阶段仍用 `pnpm practice` 与 `pnpm assess`。

<!--@include: ../../exercises/phase-02/contract.md-->

## 分级提示

::: details 提示一 · 问题拆分
<!--@include: ../../exercises/phase-02/hints/01.md-->
:::

::: details 提示二 · 定位 API
<!--@include: ../../exercises/phase-02/hints/02.md-->
:::

::: details 提示三 · 操作顺序
<!--@include: ../../exercises/phase-02/hints/03.md-->
:::

## COURSE-014 · 独立考核

合上提示，进入[第二阶段评分表](../assessments/phase-02.md)。先保存自己的答卷，再看折叠解析。初始 `pnpm assess:node` 三项失败。完成后按[记录方法](./index.md#记录进度)记录自己的判断。需要排错时回到[故障手册](./handbook.md)或[阶段目录](../roadmap/02.md)。
