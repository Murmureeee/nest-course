# 开始学习

## 安装与启动

推荐 Node.js 24.12+ 的 LTS 补丁版本或当前 Node 26 LTS，pnpm 11.21.0。阶段 01 只需要本机、两个终端和编辑器。没有数据库、Docker 或云账号前置条件。以下命令均从仓库根目录执行。

```powershell
node -v
pnpm -v
pnpm install --frozen-lockfile
pnpm dev
```

若缺少 pnpm，可以使用 `npm install --global pnpm@11.21.0`。在浏览器打开终端输出的本地地址，默认 http://127.0.0.1:5173/ 。按 Ctrl+C 关闭。阅读 [01.01 从前端走到服务端](../courses/01/01.md) 开始第一个实验。

## 第一周怎么安排

| 时间 | 教材 | 动手成果 |
| --- | --- | --- |
| 第一天 | 01.01～03 | 客户端脚本、Network 观察和端口排查，比较 404 与连接失败 |
| 第二天 | 01.04～06 | 类型擦除反例、手写 HTTP 入口、Request ID |
| 第三天 | 01.07～09 | 分页、字段校验、并发提交与错误契约 |
| 第四天 | 01.10～11 前半 | 测试隔离、工单详情与过滤 |
| 第五天 | 01.11 后半 | 创建与冲突、独立加反例、审查重构 |
| 第六天 | 01.12 | 阶段测评、补练、周复盘 |

建议每日 6～8 小时。每课的时长是第一遍阅读和跟做预算，剩余时间脱离教材重做、调试、复盘。已熟悉的概念用验收题验证，卡住时先记下预测和事实之间的差异。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `pnpm hello` | 最小服务，3100 端口 |
| `pnpm example` | 用户目录，也用 3100，两者择一 |
| `pnpm lab` | 自动分配端口，顺序发出八个请求，执行后关闭 |
| `node exercises/phase-01/start.ts` | 手动体验工单练习，端口 3101 |
| `pnpm practice 01-detail` | 只验收第一部分，起点预期失败 |
| `pnpm practice` | 运行全部独立练习 |
| `pnpm check` | 类型、lint、格式、测试、文档构建和浏览器检查，需 Chrome 或 Edge |

## 记录进度

本地开发站每课底部可标记已读。勾选不会直接获得掌握等级。在仓库根目录执行下面的命令，操作会更新本机文件。只在实际达到相应状态后记录。

```powershell
pnpm learn
pnpm learn 01.01 read
pnpm learn 01.01 practice 0 "能读取用户，待复现连接失败"
pnpm learn 01.01 pass 3 "独立运行客户端，明确区分 404 与拒绝连接"
```

`learning/progress.json` 是事实来源，`learning/current.md` 为派生视图。先推荐未读章节，读完再回到尚未通过的章节。静态预览不写入本机数据。开始新对话可以说「读取学习记录，继续学习」。遇到问题先看[术语与故障手册](./handbook.md)。

## 代码怎么管理

在 study 分支写练习，先用 `git status` 确认当前分支。main 保留教学基线。完整参考解放在 reference 分支，完成后用 `git diff HEAD reference -- exercises/phase-01/starter` 比较。未提交的实现可用 `git diff reference -- exercises/phase-01/starter` 对照，方向相反。避免切换分支覆盖当前工作。
