# 从外部输入到 Mini IoC

安装后在根目录先跑 `pnpm lab:ts`。看到两组预期编译诊断后命令正常退出，表示示范按预期重放。`pnpm sandbox 03.01` 把示范放到 learning，重复运行拒绝覆盖。可用 `pnpm sandbox 03.01 retry` 另建一份。练习放 `exercises/phase-03/starter`，示范和练习各有自己的文件。

## 第一次独立做题

先只跑 `pnpm practice:ts -t P31`。`-t` 按测试名选择行为。看第一处红字，待实现 decodeBudget 指向 jobs.ts。保留导出的名字和参数类型，把占位抛错换成自己的处理，参数前的下划线可以去掉。比如第一步只试一个残缺 JSON。原命令复测，观察失败是否已经推进到下一种输入。若显示 0 tests、找不到文件或工具无法启动，先回到[命令与环境](./index.md)，此时还没有得到作答反馈。

| 选择词 | starter 下的文件 | 第一处反例与提示 |
| --- | --- | --- |
| P31 | jobs.ts | [数字字符串不是整数输入](../courses/03/01.md) |
| P32 | jobs.ts | [重复 start 与完成后的再操作](../courses/03/02.md) |
| P33 | jobs.ts | [超预算后还有便宜项](../courses/03/03.md) |
| P34 | jobs.ts | [新增键与策略写反](../courses/03/04.md) |
| P35 | jobs.ts | [同名符号与零值](../courses/03/05.md) |
| P36 | dependencies.ts | [构造位置与方法位置](../courses/03/06.md) |
| P37 | dependencies.ts | [继承的记录](../courses/03/07.md) |
| P38 | dependencies.ts | [第一次发送抛错](../courses/03/08.md) |

给 P32 的 Event 临时增加一项，给 P34 的 faults 临时增加 `LATER: { retry: true }`，分别用 `pnpm typecheck` 确认未处理会出错。另试 BUSY 错配 stop。P34 要把占位 Policy 换成根据 faults 自动得到的类型，不能手写固定联合。恢复后重新检查。Vitest 只验证运行结果。这些静态反例需要单独保存。`pnpm practice:ts -t "P3[1-8]"` 选中八题。首次学习到此先去 [04.01](../courses/04/01.md)。

## 04.10 之后再读 · 容器公开契约 {#ioc}

回到 [03.09](../courses/03/09.md) 的树实验再打开 container.ts。调用者提供一个不重复登记的数组，每项给 token、按顺序排列的 deps 和同步 build。令牌允许非空字符串、有描述的 Symbol 或具名无参类。测试不要求处理未命名键、异步工厂和重复登记。工厂可以返回任意值。只有 resolve 被调用时才按需构建。调用者可将同一份定义交给不同容器，不允许把缓存写回定义。基线忽略考核的可选字段。

| 根目录命令 | 必须观察的行为 |
| --- | --- |
| `pnpm practice:ts -t P39a` | 工厂起初零次。同一容器重复解析拿到同一引用，另一个容器递增标识 |
| `pnpm practice:ts -t P39b` | 按 deps 顺序传参，共享叶子只建一次，同名 symbol 互不覆盖 |
| `pnpm practice:ts -t P39c` | 抛 Error，消息含 `missing: Report -> mail -> smtp`，类用 name、符号用 description |
| `pnpm practice:ts -t P39d` | 从根到重复节点如 `cycle: root -> A -> B -> A`，也能报告自环 |
| `pnpm practice:ts -t P39e` | 工厂原错原样抛出，下一次能重试。成功返回 undefined 也只建一次 |

初始均为待实现 createContainer。每做一项先重跑对应命令，回归 `pnpm practice:ts` 后再做[独立考核](../assessments/phase-03.md)。测试里的图可以读，代码由你设计。
