# 文档站

## Sub-features

移动布局、课程导航、Mermaid、提示、搜索、代码引入。

## How to get to it

从首页进入第一课，再进入学习路线。

## Driving it with Playwright

pnpm build 后运行 node scripts/check-site.ts。点击课程链接、展开提示、搜索工单收件箱并检查第一阶段示例。截图与 verified.json 作为证据。

## Gotchas

构建前运行会读到旧站点。缺少字体时图表仍须显示，不能依赖公网请求。
