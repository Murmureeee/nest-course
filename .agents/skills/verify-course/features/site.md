# 文档站

## Sub-features

移动布局、课程导航、Mermaid、提示、搜索、代码引入。

## How to get to it

从首页进入第一课，再进入学习路线。

## Driving it with Playwright

pnpm build 后运行 node scripts/check-site.ts。点击课程链接、展开提示、搜索工单收件箱并检查第一阶段示例。截图与 verified.json 作为证据。

复现 GitHub Pages 时在独立终端将环境变量 `COURSE_BASE` 设为 `/nest-course/` 再执行 `pnpm check`。静态站检查只在该路径提供文件，验证首页、章节、学习路径、图标、搜索链接和本机记录命令。开发站的进度检查仍在根路径使用临时档案。发布后从 [线上首页](https://murmureeee.github.io/nest-course/) 点击第一课并刷新，验证深链接与搜索均可访问。

## Gotchas

构建前运行会读到旧站点。缺少字体时图表仍须显示，不能依赖公网请求。
