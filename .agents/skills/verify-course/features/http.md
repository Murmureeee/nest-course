# HTTP 实验

## Sub-features

首页有四个只读模拟。真实服务支持用户查询、创建和错误处理。

## How to get to it

在首页切换按钮，随后执行 pnpm lab。

## Driving it with HTTP

pnpm test:integration 通过回环地址验证头部、语义与读回。关注两次并发创建只产生一个 201，另一个 409。

## Gotchas

浏览器模拟未经过 HTTP。进程重启时模拟数据重置。
