# 学习进度

## Sub-features

标记读过、恢复下一章、证据隐私。

## How to get to it

开发站第一章底部有标记按钮。静态站显示命令。

## Driving it with Playwright

执行 node docs/.vitepress/check-progress.ts。通过真实页面勾选后，首页在刷新后仍可继续 01.02。脚本验证独立的临时档案。

## Gotchas

不可覆盖学习者自己的 learning/progress.json。读取错误必须显式报告。
