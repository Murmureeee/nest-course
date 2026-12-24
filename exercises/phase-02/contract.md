## COURSE-011 · 批量生成日报

编辑 `exercises/phase-02/starter/budget.ts`。保留 `runBatch<T>(tasks, limit)` 的签名。tasks 是尚未执行的异步函数数组，每项不接收参数。运行 `pnpm practice:node 01-budget`。

- limit 为正整数。非法时以 RangeError 拒绝，不启动任务。合法预算下空数组得到空数组。任务少于名额时无需补足。
- 按下标递增启动，最多 limit 项同时在途。有空位就启动下一项，不能等待整批结束。全部成功时按输入顺序返回结果。两席、三任务 A/B/C，先放行 B，应在 A 完成之前看到 C 启动。
- 观察到首个错误后停止领取，等待已经开始的其余任务结算，再以原错误拒绝。自行增加同步抛错和失败后第二个任务也拒绝的反例。不要假设已经发出的写入会自动撤销。

## COURSE-012 · 下载固定归档

编辑 `exercises/phase-02/starter/archive.ts`。工厂 `createArchiveServer(open, limit)` 返回未监听的原生 HTTP Server。open 为无参函数，每次同步返回新的 Node Readable 字节源，也可能直接抛错。limit 留给阶段考核。运行 `pnpm practice:node 02-download`。

| 条件 | 应看到的结果 |
| --- | --- |
| GET /api/v1/archives/daily | 200，text/csv，正文逐字节一致。第一块不等文件结束就能送达 |
| 未知目标、额外片段、越界尝试 | 404，RESOURCE_NOT_FOUND，不打开源。练习只接受上表的固定请求目标，不带查询串 |
| 已知目标的 POST 等其他方法 | 405，METHOD_NOT_ALLOWED，Allow 为 GET，不打开源。HEAD 遵守无正文的 HTTP 语义 |
| open 同步抛错 | 500，INTERNAL_SERVER_ERROR，不暴露文件名、路径或堆栈，下一次仍可读 |

每次请求分配新的非空 X-Request-Id。能发送正文的错误使用 application/problem+json，包含稳定的 type URI、title、匹配的 status、字符串 code 与头部一致的 requestId。成功响应保持 CSV。不要读取 URL 指定的磁盘文件。练习的数据完全由传入的 open 提供。

## COURSE-013 · 慢读与中断

继续编辑同一工厂。运行 `pnpm practice:node 03-cancel`。不要依赖请求体读完作为客户端已经下载完成的标记。

1. 暂停消费时限制上游预读，不允许把整个文件缓存下来。测试按需生成 1024 块、每块 64 KiB，客户端暂停 150 毫秒时不能已耗尽。主动断开后测试在 2 秒内观察源 closed，并从同一实例再次下载。
2. 第一块发出后源报错，客户端应识别到不完整的传输。保留已发送的原字节，不拼接错误 JSON，不产生无人处理的拒绝。
3. 执行 `pnpm practice:node`，预期八项通过。再运行 `pnpm lab:node 16 8 archive`。第三个参数会把实验中的文件源交给你的工厂，检查完整与中断两轮。记录 RSS、首块、总时间、源关闭和读到的字节。用 8 与 48 MiB、相同速率重放。有限样本只能发现反例，还要结合缓冲上限和同时下载数解释最坏情况。
