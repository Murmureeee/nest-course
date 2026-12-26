---
prev: false
next: false
---

<script setup>
import FirstRequest from '../.vitepress/theme/FirstRequest.vue'
import RequestBench from '../.vitepress/theme/RequestBench.vue'
</script>

# HTTP 实验 · 请求走到了哪一步？

两个实验都使用独立的用户查询示例。网页直接调用示例的查询函数，无需启动服务。示例里的 `/api/v1/users` 与 WorkHub 的工单路由各自独立。

## 没有收到响应，还是收到了 404？

先选用户 1，再选 99，最后保持 99 不变，点「停止服务」。猜猜哪一步还能看到状态码。

<FirstRequest />

查不到用户时，服务已经收到请求，还能回复 404。连接都没建立时，客户端收不到这次 HTTP 响应。只看「没有数据」无法区分这两种情况。

## 路径和查询参数分别改变什么？

重新看一组独立的模拟请求。选「翻到第二页」，观察问号后面的参数如何改变结果。再试「非法页码」，对比它和「查无此人」的响应。

<RequestBench />

**小练习**　在课程仓库根目录运行 `pnpm lab:http`。这次脚本会临时启动真正的本机 HTTP 服务。找到前三次请求，分别说出哪次读到了用户、哪次找不到资源、哪次连查询参数都不合要求。脚本退出时会关闭服务。

::: details 对照答案
用户 1 存在，得到 200。用户 99 不存在，得到 404。页码 0 不符合这个接口的约定，得到 400。后两次都有响应，排查时先核对输入。
:::

[回到 01.02 路由与查询参数](../nest/01/02.md) · [查看概念专题](./index.md#network)
