# 两组实验的重放与依据

课程根目录先按锁文件安装，后续实验均在本机完成。示范使用 Node 24.24.0、26.13.0，pnpm 11.21.0，TypeScript 6.0.3，reflect-metadata 0.2.2，Nest common、core、platform-fastify 12.7.6，Fastify 5.12.10，Zod 4.6.7，RxJS 7.8.2，Ajv 8.20.0。`pnpm list --depth 0` 查看自己安装的版本。CLI 12.1.0 配套 schematics 12.0.17，共用 DevKit 22.2.7。其他环境的生成文件不同时先读自己的 package.json、tsconfig 和入口。

## 为什么要分两份配置

`pnpm lab:ts` 会先运行普通 TS，再分别执行 `pnpm exec tsc -p examples/standard`、`pnpm exec tsc -p examples/meta` 对应的编译器命令，成功才让 Node 运行 dist 下的 JS。最后只检查负例诊断。根配置仍用于可擦除 TS。要定位单项可按 [03.13](../courses/03/decorators.md) 分开跑。

| 固定输入 | 本地观察 | 可以得出的结论 |
| --- | --- | --- |
| Meter.read('ms') | 传统接收目标、键、描述符，参数标记得到 0，Reflect 查到 String。标准收到方法和 context，查到 undefined | 两套调用约定不同。传统参数装饰器在标准配置中 TS1206，方法签名冲突 TS1241。标准配置强开元数据 TS5052。失败组合无运行结论 |
| 同一个 Log、同一张登记表 | Value 留 Log 能启动，Typed 留 Function、Contract 留 Object，后两者启动失败。Explicit 留 Object，另有 Inject(LOG)，能取到同一 Log | 对照 JS 而非从变量名猜令牌。选择传统配置、保留类值导入，接口用明确的运行时键 |
| 同一输入 1、99 | 列表与 Map 两次都返回 Lin 和无记录。只追加列表后会分叉 | 示例只保证相同快照下的行为，未承诺同步更新 |

[TS 装饰器发布说明](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#decorators)写明参数及 emitDecoratorMetadata 的限制。[元数据选项](https://www.typescriptlang.org/tsconfig/emitDecoratorMetadata.html)给出生成示例。[Node 类型擦除](https://nodejs.org/api/typescript.html)与 [ESM 扩展名](https://nodejs.org/api/esm.html#mandatory-file-extensions)解释为何要编译。安装包 `node_modules/@nestjs/core/injector/injector.js` 的 reflectConstructorParams 可核对如何覆盖显式位置。该实现和生成的辅助函数名字均可能变化。

## 书目实验文件树 {#books}

每课只需要一份干净起点。`pnpm sandbox 04.05` 复制下列源码到 learning/04.05，若重来用 `pnpm sandbox 04.05 second`，后续路径相应换为 04.05-second。示范与应用练习互相独立。忘记进度时先按当课首条命令得到默认输出，再只改该课的文件。

```text
examples/nest/
  tsconfig.json       本地编译配置
  health.ts           独立的最小健康服务
  app.ts              完整服务的入口和应用工厂
  books.ts            控制器、书架、模块和公开字段
  validation.ts       标准校验与编号管道
  access.ts           请求记录、守卫与操作者
  clock.ts            计时拦截器
  errors.ts           异常过滤器
  openapi.ts          契约文档
  loopback.ts         选择 Fetch 可访问的本机地址
  share.ts            从控制器和存储模块读取同一本新书
  probe.ts            自行启动两组实例验证
  dist/               tsc 生成同名 JS
labs/request.ts       终端 B 用的小客户端
```

例如在 A 编译 `pnpm exec tsc -p learning/04.05` 后执行 `node learning/04.05/dist/app.js`，B 运行 `node labs/request.ts /api/v1/books/1`。B 只传路径即 GET，第二个参数若有则 POST，普通文字作为 title 并附加一个伪造 owner。empty 表示空对象，broken 表示单个左花括号。第三个参数默认 editor，可用 reader 或 none。第四个参数默认 application/json。服务只监听 127.0.0.1:3104，若被自己的旧服务占用先在原终端 Ctrl+C。示范不会自动重启。B 自行退出，A 用 Ctrl+C 关闭。

## 同输入，两个传输入口

根目录执行 `pnpm lab:nest`，不用预先启动服务。两组实例使用同一组输入，各自从头开始。inject 不 listen，tcp 用临时端口和 fetch。它们各有 16 次场景检查，另读文档，对已声明路径逐个核对状态、必要头和响应 schema。最后 share.js 用同一应用里的两个模块复核共享。随机 ID 和耗时每次变化，比较关联与先后。

| 输入 | 实测第一处分歧与选择 |
| --- | --- |
| health、带查询的 health、missing | 原始 hello 200/404/404，解析 pathname 的原生示范与 Nest 都是 200/200/404。路由用路径匹配，查询另取 |
| editor 与有效正文 | middleware → guard → start → controller → value → end，201。读回 200，重复 409 |
| 同一角色，改为空对象 | start 后 invalid → error → end → filter，422。只有 next 通知的计时会漏掉它，选 finalize |
| 空对象只换 reader | guard 后直接 filter，403。none 401。两种都没有进入计时范围 |
| 保持 editor，改坏 JSON | middleware 后直接 filter，400。超过 16 KiB 为 413 |
| 非 JSON 的 text/plain | 初版只在控制器查媒体类型，先在管道得到 422。提前到守卫后得 415。只说明当前解析器和注册位置的配合 |
| 存储里放空标题 | 读取触发安全 500。去掉成功输出投影会多出 owner。保留独立的字段断言和文档校验 |

对照 [Nest 请求顺序](https://docs.nestjs.com/faq/request-lifecycle)、[自定义令牌](https://docs.nestjs.com/fundamentals/custom-providers)、[Fastify 测试](https://fastify.dev/docs/latest/Guides/Testing/)、[Zod 规则](https://zod.dev/basics)、[JSON Schema 转换](https://zod.dev/json-schema)、[RxJS finalize 源码](https://github.com/ReactiveX/rxjs/blob/7.8.2/src/internal/operators/finalize.ts)、[OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html) 与 [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html)。离线时在 node_modules/@nestjs/common 下读 `pipes/standard-schema-validation.pipe.js` 与同名声明，找 metadata.schema、transform、exceptionFactory 和 custom 分支。参数选项见 `decorators/http/route-params.decorator.d.ts`。适配器错误映射见 `node_modules/@nestjs/platform-fastify/adapters/fastify-adapter.js` 的 mapException。

课堂仅验证固定数据、单进程内存与本机假身份。未覆盖真实授权、网络代理或完整文档合规。提示撤除的节奏仍需真人试学。

## 明明监听成功却出现 bad port

操作系统可以把 10080 分给临时监听器，[Fetch 标准的限制表](https://fetch.spec.whatwg.org/#port-blocking)却禁止访问这个端口。本机用同一非法分页请求验证，受限端口在客户端就被拒绝，服务端收到零次。改用允许的端口才收到 400 INVALID_PAGINATION。测试助手在第一次发送前检查实际地址，遇到限制就先释放再申请。已经进入业务的请求失败时不重放，避免重复写入。无需修改系统端口范围。
