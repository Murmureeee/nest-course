# 03.05 数组与空值

**第一份日报一定存在吗？**

每天的报表清单长度不同。有时第一条没填上限，有时今天一条也没有。上次的 `report.limit ?? 2` 能处理第一种情况，清单为空时会顺利走到 `??` 吗？

## 先找到一行，才能读它的字段

用一对方括号把多项按顺序排在一起，就得到**数组**。位置从 0 开始计数。`[daily, weekly]` 的第 0 项是 daily，第 1 项是 weekly。`[]` 是空数组。先在终端执行 `pnpm sandbox v3:03.05`，再把下面的程序保存到对应文件。

```ts [learning/ts-03.05/report.ts]
type Report = { title: string; limit?: number }

function firstLimit(rows: Report[]): number {
  return rows[0]?.limit ?? 2
}

const daily = { title: '日报' }
const weekly = { title: '周报', limit: 0 }
const monthly = { title: '月报', limit: 4 }
console.log(firstLimit([]), firstLimit([daily]), firstLimit([weekly]), firstLimit([monthly, weekly]))
```

在类型的位置，`Report[]` 表示「成员都符合 Report 的数组」，没有要求它至少有一项。在取值的位置，`rows[0]` 指「拿第一项」。用最后一次调用跟一遍。数组里有月报和周报，第一项是月报，读到的上限是 4。

```mermaid 先判断第 0 项是否存在。没有这一项和这一项没有字段，最终都走到默认值。
graph TD
  A[读取第 0 项] -->|有| B[读取 limit]
  A -->|无| C[undefined]
  B -->|没填| C
  B -->|填了| D[保留数字]
  C --> E[默认值 2]
```

问号和点号写在一起的 `?.` 叫**可选链**。如果它左边是 `undefined` 或 `null`，就停下这次读取，给出 `undefined`。有这一项才去读它的 limit。然后 `?? 2` 处理没取到数值的情况。

```powershell
pnpm exec tsc -p learning/ts-03.05
node learning/ts-03.05/report.ts
```

## 拿掉一个问号

核对输出 `2 2 0 4`。只把 `rows[0]?.limit` 改成 `rows[0].limit`，保留 `?? 2`。预测四次调用里哪一次会先停住。重新检查，并用 Node 看看它是否还能打印完整的一行。

::: details 为什么连第二个 2 也没看到
项目启用了 `noUncheckedIndexedAccess`。检查器把普通数组的下标结果当作可能不存在的值，在这里报告 TS2532。运行时，第一次调用要从 undefined 读取 limit，立即抛出 TypeError。`console.log` 还在计算第一个参数，连打印都没开始。恢复可选链再试。
:::

把最后一个数组的成员换个顺序，检查应该仍然通过，输出的最后一项变成 0。若函数只负责读取，可以把参数类型改成 `readonly Report[]`。临时在 return 前加 `rows.push(daily)`，检查器会阻止通过这个参数追加成员。撤掉这一行。这项限制只约束此处的写法，外面的数组仍可以被拥有它的代码修改。

## 给预览页取标题

合上上面的代码。写一个函数，只取列表第一条的标题。空列表显示「暂无报表」，第一条标题为空字符串时保持空字符串，第二条即使有标题也不要代替第一条。

::: details 从输出中区分空白
分别传入空列表、第一条标题为空的两条记录和有标题的单条记录。打印时在结果两侧加方括号，前两次应得到 `[暂无报表]` 和 `[]`。前两项相同，检查默认值条件。
:::

现在每份配置能写数字，也能省略。管理员又加了一个明确的选项「自动」，用它时准许 4 个名额。它和漏填的 2 要分开处理。
