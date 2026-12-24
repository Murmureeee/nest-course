# 03.14 Reflect 元数据

**为什么换个导入就启动失败？**

调用者以前亲手把日志传给工厂。现在要由 Nest 创建读取器，并把日志传到构造函数的第一个位置。**运行时元数据**是程序运行时还能读到的附加信息。类型检查通过，留下的信息却未必足以找到日志。

<span id="先试一张附加便条"></span><span id="只换第-0-个位置的写法"></span><span id="实验-·-从-js-找第一个分歧"></span><span id="固定断言-检查修复是不是真的发生"></span>

## 只改一行导入

`examples/meta/readers.ts` 里的 `Value` 和 `typed.ts` 里的 `Typed` 都写 `constructor(readonly log: Log) {}`。两个类上都有 `@Injectable()`，让传统编译器为这个类写出参数信息。比较它们取 Log 的方式。

```diff
- import { Log } from './log.js'
+ import type { Log } from './log.js'
```

前者导入运行时的类，后者只给检查器使用。假设登记表按 `Log` 这个类找实例。遮住输出，预测两种写法在生成的 JS 里能否留下同一个键。

在根目录执行这一行。`Reflect.defineMetadata` 按键把附加信息记在目标上，getMetadata 按同一个目标取。这里把普通对象当目标，第二次换了另一个空对象。

```powershell
node --input-type=module -e "import 'reflect-metadata';const a={};Reflect.defineMetadata('unit','ms',a);console.log(Reflect.getMetadata('unit',a),Reflect.getMetadata('unit',{}))"
```

结果是 ms undefined。`design:paramtypes` 是传统编译器写的特定键，值是按参数顺序排列的构造器数组。查类的构造参数时，目标就是类本身。上节查的是实例方法，所以目标换成原型，另给方法名。getMetadata 可能沿原型链查找，getOwnMetadata 只查目标自己的记录。

`Reflect` 需要先加载 `reflect-metadata` 才有这里的读写方法。下面的探针只请 Nest 创建对象，不监听端口。每轮 `providers` 都登记了 Log 和它的另一个名字 LOG。`Symbol('log')` 在 `log.ts` 只创建一次。`useExisting` 表示用已有对象。

还有一处显式指令。`@Inject(LOG)` 要求 Nest 在这个位置用 LOG 查找对象。Value 用类，Typed 只导入类型，Contract 依赖接口，Explicit 给同一个接口另外指定了 LOG。先预测哪两组能启动。

::: details 四个读取器的完整声明
下面三份文件在同一个目录。`implements Writer` 要求 Log 的实例满足接口，只做静态检查。`constructor(readonly log: Log) {}` 是 TS 的参数属性简写，相当于先声明只读字段 `readonly log: Log`，再在构造函数中 `this.log = log`。这也需要编译。`@Injectable()` 给类加上 Nest 可读取的标记，实际登记由下方模块负责。

<<< ../../../examples/meta/log.ts

<<< ../../../examples/meta/readers.ts

<<< ../../../examples/meta/typed.ts

:::

```powershell
pnpm sandbox v3:03.14
pnpm exec tsc -p learning/ts-03.14
node learning/ts-03.14/dist/probe.js
```

在副本 `dist/readers.js` 和 `dist/typed.js` 里搜 `design:paramtypes`。先比较数组第 0 项，再看输出中的 `logged` 或启动错误。此处的 NodeNext 配置和 TypeScript 6.0.3 得到下面的结果。

| 读取器 | 参数记录 | Nest 怎样查找 |
| --- | --- | --- |
| Value | Log | 类值和登记相同，能写日志 |
| Typed | Function | 类型导入擦除，找不到这个键 |
| Contract | Object | 接口 Writer 只描述形状，也没有对应登记 |
| Explicit | Object | `@Inject(LOG)` 指定第 0 项另用 LOG，取得原来的 Log |

后两行的数组相同。打开 `dist/readers.js` 里的 `__param(0, Inject(LOG))`。这一步在显式指定查找键，接口本身仍然没有变成运行时的值。

::: details 如果把 Typed 的导入改回去，为什么探针反而失败
只把副本 typed.ts 的 `import type` 改成 `import`。重跑后两行。观察 Typed 先打印 Log 和 logged，随后**旧断言故意失败**，因为它仍预期这组无法启动。到 probe.ts 的最后一个比较中给成功条件加 `|| reader === Typed`，再跑四组。对照原样可用 `pnpm lab:ts`。到此可以暂停。
:::

<span id="排错-·-一条启动报错有三个检查点"></span>

```mermaid 两个构造函数都写了 Log。生成的参数信息不同，按类查找就会走到不同结果。
graph TD
  A[普通导入] --> B[留下 Log]
  D[仅类型导入] --> E[留下 Function]
  B --> C[找到登记]
  E --> F[找不到登记]
```

## 查的是自己还是父类

如果元数据根本没出现，查类上是否有装饰器、编译开关和 reflect-metadata 加载时机。若数组里是笼统的构造器，回到类型导入或接口。若已经是需要的类，还要看能否从该模块找到登记。不要注册全局 Object 来应付这条错误，它无法表达你要的业务依赖。

在根目录对照一次继承。`extends` 写在类声明中表示子类继承父类的行为。下面只给父类登记，子类没有自己那份。输出 ms 和 undefined，说明“能查到”和“自己声明过”有区别。

```powershell
node --input-type=module -e "import 'reflect-metadata';class A{};class B extends A{};Reflect.defineMetadata('unit','ms',A);console.log(Reflect.getMetadata('unit',B),Reflect.getOwnMetadata('unit',B))"
```

<span id="独立练习"></span>

## 换成只读取自身声明的工具

实现 `dependencies(target)`。只取目标自身的 design:paramtypes，按原顺序返回数组副本，无记录返回空数组。要求父类有记录、子类没写时仍返回空数组，调用者修改返回数组不能破坏原数据。

用 `pnpm practice:types -t P37` 复测。

::: details 先手工写两项
把前面的继承示范中的 ms 换成 [String, Number]，看目标有没有换。
:::

::: details 先查自有，再拷贝
Reflect 的返回可先存为 unknown，用 `Array.isArray` 判断，`slice()` 不传参数可复制一层。
:::

<span id="自测与验收"></span>

## 在这里独立验收

用 `pnpm practice:types` 一次回归任务与依赖练习。合上示范，做[第三阶段的投递变式与排错](../../assessments/phase-03.md)。保留注入失败和修复后的 JS。下一次会沿用其中的运行时类、装饰器和登记表，第一次把应用接到端口。
