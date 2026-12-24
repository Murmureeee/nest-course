# 独立练习 · 日报归档

阅读[输入、输出与故障契约](./contract.md)，在自己的副本保留两个入口签名，自行设计实现。也可直接看站内[实验与练习指南](../../docs/guide/node.md)。从仓库根目录运行。

| 任务 | 命令 | 目标 |
| --- | --- | --- |
| COURSE-011 | `pnpm practice:node 01-budget` | 限制在途数、补位、失败收尾 |
| COURSE-012 | `pnpm practice:node 02-download` | 首块、允许的路径、打开失败 |
| COURSE-013 | `pnpm practice:node 03-cancel` | 背压、取消、源错误 |
| COURSE-014 | `pnpm assess:node` | 按[独立考核](../../docs/assessments/phase-02.md)验证新增要求 |

保留三组基线共八项，单独跑三项考核。起点的「待实现 runBatch」与 HTTP 501 是预期失败。不要通过修改测试或示例消除失败。先重放一项，再自行实现。分级提示依次为[问题拆分](./hints/01.md)、[API](./hints/02.md)、[操作顺序](./hints/03.md)。

手动预览运行 `node exercises/phase-02/start.ts`。在另一个终端请求 `curl.exe -i http://127.0.0.1:3103/api/v1/archives/daily`，完成后在原终端按 Ctrl+C。测试使用独立临时端口。
