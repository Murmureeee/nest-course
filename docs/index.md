---
aside: false
outline: false
pageClass: course-start
prev: false
next: false
---

# NestJS 实战课

从第一条 HTTP 请求开始，和小团队一起做一个工单系统 **WorkHub**。先让同事能报修、领取工单，再让多家公司共用服务，各自管理自己的数据。最后，把通用代码做成你自己的 **NestJS 启动脚手架 CLI**。

<div class="start-actions">

[从 01.01 创建 WorkHub →](./nest/01/01.md)

第一次来？先看[环境准备](./guide/index.md)或[六阶段学习路线](./roadmap/index.md)。

</div>

## 沿着主线学

主线 **01～06 共 53 课** 已全部开放。会读基本的 JavaScript 就可以从第一课开始，数据库和多租户会在用到时讲。

1. **[NestJS 核心上手](./roadmap/01.md)**　用内存数据跑通工单的新增、查询、修改和删除。
2. **[深入 DI、请求管道与测试](./roadmap/02.md)**　跟踪一次请求如何被校验、处理和记录，给接口加上测试。
3. **[数据库与多租户建模](./roadmap/03.md)**　用 Prisma 和 PostgreSQL 保存工单，处理两个人同时领取的情况。
4. **[认证、授权与多租户隔离](./roadmap/04.md)**　登录后切换公司，验证另一家公司的工单不会出现在列表里。
5. **[工程化与生产能力](./roadmap/05.md)**　加入日志、缓存与后台通知，让团队能部署和排查问题。
6. **[自建脚手架 CLI](./roadmap/06.md)**　生成一个独立工程，用它完成书签服务。

## 想继续深入？

[进阶实战](./roadmap/extensions.md)有五个独立专题。想让工单先审批再领取，可以直接做[服务台审批](./extensions/architecture.md)。想弄清某个现象的原因，可以随时打开[后端基础与核心原理](./concepts/index.md)，例如[类型导入为什么影响依赖注入](./concepts/metadata.md)。遇到报错，先查[排错手册](./guide/handbook.md)。
