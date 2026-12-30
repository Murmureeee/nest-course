---
aside: false
outline: false
pageClass: course-start
prev: false
next: false
---

# NestJS 实战课

从第一条 HTTP 请求开始，和小团队一起做一个工单系统 **WorkHub**。先让同事能报修、领取工单，再让多家公司共用服务，各自管理自己的数据。最后，交给同事一份能部署、能排查问题的多租户后端。

<div class="start-actions">

[从 01.01 创建 WorkHub →](./nest/01/01.md)

第一次来？先看[环境准备](./guide/index.md)或[五阶段学习路线](./roadmap/index.md)。学过旧版的同学可以[找到上次的进度](./roadmap/index.md#resume)。

</div>

## 沿着主线学

主线 **01～05 共 68 课**，其中 [05.08 定时任务](./nest/05/08.md) 可跳过。第一次写代码，可以先做一个[JavaScript 小练习](./guide/index.md#warmup)。数据库和多租户会在用到时讲。

1. **[NestJS 核心上手](./roadmap/01.md)**　用内存数据跑通工单的新增、查询、修改和删除。
2. **[依赖注入、请求处理与测试](./roadmap/02.md)**　跟踪一次请求如何被校验、处理和记录，给接口加上测试。
3. **[数据库与多租户建模](./roadmap/03.md)**　用 Prisma 和 PostgreSQL 保存工单，处理两个人同时领取的情况。
4. **[认证、授权与多租户隔离](./roadmap/04.md)**　登录后切换公司，验证另一家公司的工单不会出现在列表里。
5. **[接口契约、可靠性与部署](./roadmap/05.md)**　加入日志、缓存与后台通知，让团队能部署和排查问题。

## 按兴趣选学

- **[进阶实战](./roadmap/extensions.md)**　用 6 个专题、28 课继续改进 WorkHub。想让同事看到工单变化就选[实时推送](./extensions/realtime.md)，想给工单加截图就选[文件上传](./extensions/files.md)。
- **[独立实战项目 · 自建 NestJS 脚手架 CLI](./roadmap/06.md)**　从空目录写一条命令，用它创建书签服务。共 8 课，可以直接[从 CLI 01 开始](./nest/06/01.md)。
- **[后端基础与核心原理](./concepts/index.md)**　用七个专题和三个配套实验追问原因，例如[登录了为什么还会被拒绝](./concepts/security.md)。

遇到报错，先查[排错手册](./guide/handbook.md)。
