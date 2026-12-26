---
prev: false
next: false
---

# Reflect 元数据与依赖注入

为什么把一次导入写成 `import type`，类型检查能通过，Nest 却不知道要注入谁？

## 先认出 Nest 查找对象的依据

实验里的读取器需要一份日志服务。容器登记了 `Log` 类，也给它取了一个别名 `LOG`。在本例的装饰器与编译配置下，TypeScript 会用 `design:paramtypes` 记录构造函数各参数在运行时可用的类型信息。Nest 可以据此查找提供者。

对比 `Value` 和 `Typed`。它们的参数都写着 `Log`，哪一个文件在编译后仍会导入这个类？

<<< ../../examples/meta/readers.ts

<<< ../../examples/meta/typed.ts

::: details 查看日志服务、令牌和实验入口
`Writer` 只描述方法的类型。`LOG` 是运行时存在的符号，`useExisting` 把它指向已有的 `Log` 实例。实验只创建应用上下文，不监听端口。

<<< ../../examples/meta/log.ts

<<< ../../examples/meta/probe.ts
:::

## 观察四次启动

在课程仓库根目录运行 `pnpm lab:ts`，在输出中找 `Value`、`Typed`、`Contract`、`Explicit`。脚本还会故意编译不兼容的装饰器配置，末尾出现 TS1241、TS1206 和 TS5052 是预期的负例。若只想重看这四次启动，编译完成后可运行 `node examples/meta/dist/probe.js`。

| 读取器 | 本例编译出的参数记录 | 观察结果 |
| --- | --- | --- |
| Value | Log | 普通导入留下了类，成功写出 `logged` |
| Typed | Function | 类型导入在编译后消失，容器找不到对应提供者 |
| Contract | Object | 接口只描述形状，无法据此定位具体日志服务 |
| Explicit | Object | `@Inject(LOG)` 明确指定令牌，成功取得同一个日志实例 |

**容易误判的地方**　后两行的参数记录一样，启动结果却不同。打开 `examples/meta/dist/readers.js`，找 `__param(0, Inject(LOG))`。它为第一个参数额外指定了查找依据。

**小练习**　对照 `examples/meta/dist/typed.js`，解释为什么仅仅把 `Log` 再登记一次也解决不了 `Typed` 的报错。

::: details 对照答案
容器已经登记了 `Log`，但这次读到的是 `Function`。按类注入时要保留普通导入。依赖接口时可以像 `Explicit` 一样显式传入已登记的令牌。
:::

[回到 01.04 依赖注入](../nest/01/04.md) · [回到 01.08 阶段复盘](../nest/01/08.md) · [查看概念专题](./index.md#design)
