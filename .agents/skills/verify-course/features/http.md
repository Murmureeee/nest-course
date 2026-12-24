# HTTP 实验

## Sub-features

第一课模拟查人和停服。「路径与查询」的请求实验台用于比较查人、翻页、查无此人和非法页码。真实服务支持用户查询、创建和错误处理。

## How to get to it

从首页经环境准备进入第一课，再到「路径与查询」切换按钮，随后执行 pnpm lab。

## Driving it with HTTP

pnpm test:integration 通过回环地址验证头部、语义与读回。关注两次并发创建只产生一个 201，另一个 409。

## Gotchas

浏览器模拟未经过 HTTP。进程重启时模拟数据重置。
