---
prev: false
next: false
---

# Reflect 元数据与依赖注入

为什么把一次导入写成 `import type`，类型检查能通过，Nest 却不知道要注入谁？

先想起 [02.01 的构造函数](../nest/02/01.md)。Nest 创建一个类时要先弄清楚，构造函数的第一个位置应该传什么。今天把问题缩到一个只有一个参数的读取器。准备好[课程仓库](../guide/index.md)的依赖，在 `nest-course` 根目录操作，全程不用起 HTTP 服务。

## 先认出 Nest 查找对象的依据

实验里的四个读取器都想要一份日志服务。容器登记了 `Log` 类，也给它取了一个别名 `LOG`。在本例的装饰器与编译配置下，TypeScript 会把构造函数参数的类型信息记在类上，这份记录的键叫 `design:paramtypes`。程序可以用 `Reflect.getMetadata` 取回来。Nest 能按这份记录查找 Provider，也可以按你显式指定的 Token 来找。

对比 `Value` 和 `Typed`。它们的参数都写着 `Log`，哪一个文件在编译后仍会导入这个类？

<<< ../../examples/meta/readers.ts

<<< ../../examples/meta/typed.ts

::: details 查看日志服务、令牌和实验入口
`Writer` 只描述方法的类型。`LOG` 是运行时存在的符号，`useExisting` 把它指向已有的 `Log` 实例。实验只创建应用上下文，不监听端口。

<<< ../../examples/meta/log.ts

<<< ../../examples/meta/probe.ts
:::

## 观察四次启动

这次先只编译这几个文件。第一条命令采用 `examples/meta/tsconfig.json`，编译出的文件在 `examples/meta/dist`。第二条命令依次建立四个互不影响的 Nest 应用上下文，打印读取器的名字、取到的记录和调用结果。

```powershell
pnpm exec tsc -p examples/meta
node examples/meta/dist/probe.js
```

如果第一条命令就报了编译错误，先核对当前目录和安装的依赖。第二条命令里有两次 `can't resolve dependencies` 是故意保留的。实验设置了 `abortOnError: false`，这一轮找不到依赖，还能接着试下一轮。用 `logged` 和两条错误先给四个类配对。

| 读取器 | 本例编译出的参数记录 | 观察结果 |
| --- | --- | --- |
| Value | Log | 普通导入留下了类，成功写出 `logged` |
| Typed | Function | 类型导入在编译后消失，容器找不到对应提供者 |
| Contract | Object | 接口只描述形状，无法据此定位具体日志服务 |
| Explicit | Object | `@Inject(LOG)` 明确指定令牌，成功取得同一个日志实例 |

**容易误判的地方**　后两行的参数记录一样，启动结果却不同。打开 `examples/meta/dist/readers.js`，找 `__param(0, Inject(LOG))`。它为第一个参数额外指定了查找依据。

## 这两个错误，能用同一种方法修吗？

先核对硬盘里的 JavaScript。这三种线索分别告诉你有没有导入类、编译器留下了什么类型记录、有没有另外指定 Token。

```powershell
Select-String -Path examples/meta/dist/readers.js,examples/meta/dist/typed.js -Pattern 'design:paramtypes|__param\(0|log.js'
```

动手前先记住自己原来的几行。只改下面的 `.ts` 文件，别直接改 `dist`。有个人练习时请先保存副本。**每次改完都重新编译**，再以 `--experiment` 运行。这个开关让脚本不再断言「必须正好那两个类启动失败」，不改变 Nest 的查找方式。

```powershell
pnpm exec tsc -p examples/meta
node examples/meta/dist/probe.js --experiment
```

**第一轮只动导入。** 打开 `examples/meta/typed.ts`，把 `import type { Log }` 改成 `import { Log }`。先说说这一步会影响哪一个读取器，再跑上面两条命令。

`Typed` 的记录从 `Function` 变成了 `Log`，这次能打印 `logged`。容器本来就登记过 `Log`，再往 `providers` 加一次也无法改变它之前拿到的 `Function`。恢复 `import type`。

**第二轮只指定 Token。** `Writer` 是接口，换成普通导入也造不出一个接口对象。试试只改 `examples/meta/readers.ts` 中 `Contract` 的构造函数，不动原有的 `Explicit`。

::: details 打开前，试着自己写出括号中的参数
```ts
constructor(@Inject(LOG) readonly log: Writer) {}
```

重复上面编译和实验的两条命令。`Contract` 仍然显示 `Object`，这次却能打印 `logged`。`@Inject(LOG)` 让 Nest 直接按 `LOG` 这个符号寻找实例，`useExisting` 再把它指向已经登记的 `Log`。
:::

恢复 `Contract` 的原始构造函数，再按本课开头的方式编译、运行，确认回到两次成功、两次预期失败。

::: details 还想看不同装饰器配置的影响
运行 `pnpm lab:ts`。这条综合命令还会做另外两组**刻意写错配置**的编译检查。看到「仅负例预期编译失败」以后，`TS1241` 和 `TS1206` 来自关闭旧式装饰器支持，`TS5052` 来自在没有启用该支持时单独要求输出装饰器元数据。它们与刚才两个类启动失败的阶段不同。在标记之前遇到的编译错误仍需排查。
:::

[回到 01.04 依赖注入](../nest/01/04.md) · [回到 02.02 自定义 Provider](../nest/02/02.md) · [回到 02.09 角色元数据](../nest/02/09.md) · [查看概念专题](./index.md#design)
