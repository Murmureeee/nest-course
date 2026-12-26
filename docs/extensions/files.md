---
prev: false
next:
  text: 进阶 05.01 Multipart 与上传限制
  link: /extensions/files/01
---

# 进阶 05　文件上传与对象存储

在 WorkHub 里打开一张工单，想给它附一张截图。先把两件东西分开看，截图本身放在哪里，工单上「有一张截图」这条记录又由谁来管？

这几课一直跟着这两样东西走。学到最后，再让上传程序退出一次，试试能不能接着传。

## 这次要做的事

- [05.01 Multipart 与上传限制](./files/01.md)　分清字段名、文件名和文件内容，给入口加上限。
- [05.02 S3 与对象存储](./files/02.md)　给两份同名文件挑选不同的键，分别读回来。
- [05.03 预签名 URL 与客户端直传](./files/03.md)　自己申请一个地址，直接上传，再回到工单确认。
- [05.04 附件权限与安全下载](./files/04.md)　从内存登记迁到数据库，测试跨团队、过期和软删除。
- [05.05 分片上传与断点续传](./files/05.md)　让进程在上传中途退出，核对进度再传剩下的部分。

## 开始前

从[阶段 05 的 WorkHub](../roadmap/05.md) 出发，保留原来的登录、成员和团队检查。第一课只在本机传一个小文本文件，后面才接选修库和对象存储。不依赖实时通信。

从[课程仓库](../guide/index.md)根目录开始，第一次先安装好依赖。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

在这里新建 `src/practice/files` 目录，自己的文件都写在里面。已经做过就接着用。命令在 `examples/advanced` 执行，`pnpm run practice:files` 编译练习，`node dist/practice/files/文件名.js` 运行结果。`src/files` 是核对用的成品，可以先合上。

第一课只用 Node.js。第二课起，在这里打开 Docker Desktop，执行 `pnpm run files:up`。它会启动选修专用的 PostgreSQL 和本机 RustFS，并为选修库准备附件登记表。已有练习数据会保留。文件仅用课程的 `paper.txt` 和代码生成的样本。

已经做过旧版实验的同学可以保留原卷。还有 `.artifacts/parts.json` 的先看[旧断点说明](./files/05.md#older)，自己写的练习另存进度。

[查看选修练习环境](../roadmap/extensions.md#lab) · [另选一个专题](../roadmap/extensions.md)
