---
prev: false
next:
  text: 进阶 05.01 文件上传与 Multipart
  link: /extensions/files/01
---

# 进阶 05　文件上传与对象存储

**「我把报错截图发到群里了，你往上翻翻。」**

Bo 往上翻了三百条，找到了四张长得差不多的截图。到底哪一张是这张工单的？

咱们干脆让附件跟着工单走。从一个小小的文本文件开始，一直做到传一半断了网，回来还能接着传。

## 这几课，咱们怎么学？

- [05.01 文件上传与 Multipart](./files/01.md)　先让 Nest 收到一个文件，数数它有多少字节。
- [05.02 对象存储与 S3 基础](./files/02.md)　刚才那个文件，关掉 Nest 还找得到吗？
- [05.03 预签名 URL 与客户端直传](./files/03.md)　让文件直接传给存储服务。WorkHub 还得做什么？
- [05.04 附件权限与安全下载](./files/04.md)　Bo 知道了附件编号，能下载另一家公司的文件吗？
- [05.05 大文件分片上传与断点续传](./files/05.md)　传完第一片就退出程序。下次打开，能不能省下已经传过的部分？

## 开始前

本专题从 [WorkHub 05](../roadmap/05.md) 出发，沿用工单、用户和租户检查。**五课都能单独在文件专题里完成**。不需要消息队列和 WebSocket。

在[装好依赖](../guide/index.md)的课程仓库根目录开一个终端。

```powershell
pnpm advanced:build
Set-Location examples/advanced
```

第一课只在本机启动一个收文件的小接口。第二课开始才用 Docker Desktop 和 S3 兼容存储 RustFS，文件留在本机，不需要云账号。

原来的「同事上传了截图，我该不该收到通知」保留在最后的[选做合练](./files/05.md#joint)。等你也想练推送了再去。

---

[回到进阶实战](../roadmap/extensions.md) · [回到 WorkHub](../roadmap/05.md)
