# 03.04 对象与可选属性

**漏填上限时，怎么读？**

「日报」和「周报」共用一个调度器。日报没填名额，应该用默认值 2。周报明确写了 0，应该留给上节的 `allowed` 拒绝。把两种情况都改成 2 会掩盖谁的错误？

## 给一组字段取个名字

`{ title: '日报' }` 是一个对象。`title` 是属性名，冒号右边的 `'日报'` 是属性值。现在把配置需要的字段单独列出来，用 `type` 给这组要求取名 `Report`。运行 `pnpm sandbox v3:03.04` 后，保存下面的文件。

```ts [learning/ts-03.04/report.ts]
type Report = {
  title: string
  limit?: number
}

function readLimit(report: Report): number {
  return report.limit ?? 2
}

const daily: Report = { title: '日报' }
const weekly: Report = { title: '周报', limit: 0 }
const monthly: Report = { title: '月报', limit: 4 }
console.log(readLimit(daily), readLimit(weekly), readLimit(monthly))
```

把第一行和第十行对在一起看。大写的 `Report` 是**类型别名**，说明对象要具备的形状。小写的 `daily` 才是运行时可以读取的对象。在类型里，`title: string` 要求有一个文字标题。`limit` 后面的问号表示这个字段可以省略，填了就要给数字。

```mermaid 同一个 Report 允许省略 limit。只有读不到值的那条路径采用默认值。
graph TD
  A[日报没有 limit] --> B[读到 undefined]
  C[周报写了 0] --> D[读到 0]
  B --> E[采用默认值 2]
  D --> F[保留 0]
```

`report.limit` 用点号读取属性。若它不存在，JavaScript 给出 `undefined`，表示这里没取到值。`左边 ?? 右边` 只在左边是 `undefined` 或明确表示空值的 `null` 时采用右边。因此 0 会原样交给后续判断。这份类型允许省略字段，没允许显式写 `null`。

```powershell
pnpm exec tsc -p learning/ts-03.04
node learning/ts-03.04/report.ts
```

## 默认值应该放在哪里

第一次应得到 `2 0 4`。只删掉 `?? 2`，预测哪里会出现红线。重跑检查，再看 Node 打印的第一项。

::: details 返回值少了一种可能
函数声明要返回数字，但日报会让它返回 undefined。检查器在 return 处给 TS2322，消息中的 `number | undefined` 表示两种可能。恢复 `?? 2`。如果换成 `|| 2`，检查照样成功，运行却得到 `2 2 4`。后者会把零也当成需要替换的值。
:::

有些代码用 `interface` 描述对象。可以只把第一行换成 `interface Report {`，保留原来的字段和右花括号，重跑这两个命令。这里两种写法约束的字段相同。后面要给「数字或一段指定文字」直接取名时会用 `type`。

## 换成提醒设置

每份提醒必须有收件人，声音开关可省略。漏填默认打开，明确关闭时保持关闭。独立写出类型和读开关的函数。再删掉一条提醒的收件人，看哪一行拒绝了它。

::: details 先验两个不同的值
只传收件人应得到 true，明确传 false 应得到 false。如果两个结果一样，复查你选的默认值运算符。删去必填收件人时应在检查阶段报错。
:::

这里的三份配置用了三个名字。把它们装进同一个列表以后，第一份配置本身也可能不存在。
