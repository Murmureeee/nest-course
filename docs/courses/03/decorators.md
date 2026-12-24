# 03.13 装饰器

**谁在调用方法前记下参数？**

要替每个读取器接好依赖，框架得先认出哪些参数需要它提供。**装饰器**是写在类、方法等声明旁的函数。这里用它在定义类时记下参数位置，等真正调用时才有参数值。

<span id="先见一次传统调用"></span><span id="实验-·-先生成-js-才能运行"></span>

## 先区分位置和值

打开 `examples/meta/legacy.ts`。`@mark` 标在方法上，`@slot` 标在参数旁。沿着同一个 `read` 看这两个时刻。

```ts
class Meter {
  @mark
  read(@slot unit: string) { return unit }
}
console.log(new Meter().read('ms'))
```

`slot` 收到的 `index` 是 0。它能不能在那个时刻就知道实参是 `ms`？只删掉最后一行调用，预测哪几行日志仍然存在。

普通实例方法保存在类的 `prototype` 对象上，实例会沿它查找方法。`Meter.prototype` 让我们在尚未 new 时也能找到 read。传统方法装饰器收到这个对象、方法键、描述符。描述符是说明一个属性如何保存和访问的对象，普通方法的 `value` 就是那个函数。`@slot` 标在参数上，第三个实参换成从 0 开始的位置。

::: details 展开两个标记函数的定义
下划线开头的名字表示这里不使用这个参数。`import 'reflect-metadata'` 只执行模块的初始化，给 Reflect 增加存取附加信息的能力。暂时只看 getMetadata 打印什么。

<<< ../../../examples/meta/legacy.ts
:::

在课程根目录运行下面三行。只改 `learning/ts-03.13/legacy.ts`。每次编辑后重新编译，编译成功才运行生成的 JS。[副本与重试](../../guide/types.md)

```powershell
pnpm sandbox v3:03.13
pnpm exec tsc -p learning/ts-03.13
node learning/ts-03.13/dist/legacy.js
```

找到 `examples/tsconfig.emit.json`。`experimentalDecorators` 选择传统协议，`emitDecoratorMetadata` 让编译器写出某些设计类型。`noEmitOnError` 禁止在失败时生成新 JS，旧文件却可能还在。`outDir` 指定生成位置。打开 dist/legacy.js，搜索 `__decorate` 和 `__param(0, slot)`。从下往上看，传给辅助函数的是定义好的方法所在对象。

::: details 谁在调用标记函数
原输出先有 parameter read 0，再有 legacy Meter read function，随后看到 String 和 ms。注释副本最后一行，重跑后两条命令，只有 ms 消失。看到 parameter 就以为已经收到实参 ms，会把参数位置与参数值混为一谈。恢复该行。
:::

<span id="排错-·-写在括号里和前面有何区别"></span><span id="构造参数有没有方法名"></span>

```mermaid 编号 0 在定义时就已确定，实参 ms 要等到真正调用才出现。
graph TD
  A[定义 Meter] --> B[slot 记录位置 0]
  B --> C[mark 处理方法]
  C -->|之后调用 read| D[收到实参 ms]
```

## 参数属于谁

传统方法装饰器收到方法所在对象、方法名和属性描述符。`descriptor.value` 在这里就是函数。参数装饰器收到目标、键和位置。方法的键是 `read`，如果标在构造函数的参数上呢？

在 legacy.ts 的 Meter 类体开头、@mark 之前插入 `constructor(@slot prefix = '时长') { console.log(prefix) }`。重跑课首的编译与 JS。多一条 parameter undefined 0，表示第一个构造参数。此时 target 是类，方法名为空。后面的「时长」才是构造发生时打印的实参。删掉最后一次 new，再对照两条记录谁留下了。

想把乱序的编号整理成一份清单，可先单独运行 `node -e "const s=new Set([10,2,2]);console.log([...s].sort((a,b)=>a-b))"`，输出 [2, 10]。Set 保留每个值一份，方括号里的三个点把成员铺进新数组。sort 用差值比较，负数意味着 a 在 b 前面。

<span id="故意把开关拨错"></span>

## 同一个 read，换一种协议

现在看另一份完整文件 `examples/standard/modern.ts`。标准方法装饰器只收方法本身和描述现场的 context。`kind` 能区分方法和其他成员，`name` 是键。这里两个 mark 都没有返回替代函数，所以 read 仍原样把单位交回。

<<< ../../../examples/standard/modern.ts

```powershell
pnpm exec tsc -p examples/standard
node examples/standard/dist/modern.js
```

预期 standard function method read、metadata undefined、ms。在 dist/modern.js 查 `__esDecorate`。undefined 只说明没拿到传统的 design:paramtypes，不代表所有元数据机制都不可用。到这里可以暂停。

::: details 两套配置混用时怎样核对编译诊断
保持传统文件不变，在根目录执行第一行切换协议，再单独对标准文件尝试写设计类型。两行都**预期失败**，不执行产物。

```powershell
pnpm exec tsc -p learning/ts-03.13 --noEmit --experimentalDecorators false --emitDecoratorMetadata false
pnpm exec tsc -p examples/standard --noEmit --emitDecoratorMetadata
```

TS1241 指出调用参数数量冲突，TS1206 指出参数处不允许装饰器。第二组 TS5052 指向开关组合。以课内 TS 6 和 Nest 参数装饰器为条件，后面选择传统配置。现在在副本 read 的参数列表末尾加 `, @slot times = 1`，让返回行变成 `return unit.repeat(times)`。用课首不带额外开关的后两行重跑，找出位置 1，再把调用次数改成 2 验证 msms。
:::

<span id="独立练习"></span><span id="自测与验收"></span>

## 收集构造参数，忽略方法参数

完成 `capture(target,key,index)`，只记录构造函数的参数位置，忽略方法参数。每个目标单独保存，`positions(target)` 返回去重并从小到大排列的副本。公开测试按传统协议直接传三项，避免测试加载器改变装饰器语义。

用 `pnpm practice:types -t P36` 复测。

::: details 区分目标
构造函数参数拿到类本身，key 是 undefined。方法参数可能是字符串键或 symbol 键。
:::

::: details 别依赖调用次序
Map 可用对象作键。`new Set([2, 0, 2])` 能去重，`[...set].sort((a,b) => a-b)` 在新数组上按数值排序。
:::

手工让位置 10 先于 2 到达。结果若仍是 10、2，检查排序用的是数字还是字符串。我们已经能记位置，框架怎么知道位置 0 要传哪个对象？
