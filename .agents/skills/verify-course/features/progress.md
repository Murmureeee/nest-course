# 学习进度

## Sub-features

标记读过、恢复下一章、证据隐私。

## How to get to it

开发站第一章底部有标记按钮。静态站显示命令。

## Driving it with Playwright

执行 node docs/.vitepress/check-progress.ts。通过真实页面勾选后，首页在刷新后仍可继续 01.02。脚本用独立的临时档案再重放阶段 01 已完成后进入 02.01，标记并刷新继续 02.02，检查标题、链接、已读计数、证据和摘要。

## Gotchas

不可覆盖学习者自己的 learning/progress.json。读取错误必须显式报告。

用临时档案验证 02.11 → 03.01、03.08 → 04.01、04.10 → 03.09，42 课读完回到未通过项，禁止把 05 列为已开放。
