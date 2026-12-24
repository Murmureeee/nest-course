# 03.02 变量与基础类型

**去掉注解后，谁会发现引号？**

日报设置里有三个值。标题是「日报」，最多同时处理 2 份，今天允许发送。上次我们在名字后写了 `: number`。今天先不写，看看检查器能从值里知道多少。

## 先看等号右边

在根目录运行 `pnpm sandbox v3:03.02`，把下面这段程序写进新目录里的 `report.ts` 并保存。只有临时加开的名额会改变。

```ts [learning/ts-03.02/report.ts]
const title = '日报'
let limit = 2
const enabled = true
limit = 3
console.log(title, limit, enabled)
```

`const` 声明的名字不能再赋值。`let` 允许同一个名字后来指向另一个值。第 4 行没有写 `let`，它在更新第 2 行的变量。打印时看到的是更新后的值。

| 值 | 它属于哪类 | 可以拿它做什么 |
| --- | --- | --- |
| `'日报'` | `string`，字符串 | 用 `title.length` 读长度 |
| `2` | `number`，数值 | 用 `limit + 1` 做加法 |
| `true` | `boolean`，布尔值，只有真和假两种 | 放进 `if (enabled)` 决定是否发送 |

```powershell
pnpm exec tsc -p learning/ts-03.02
node learning/ts-03.02/report.ts
```

看到 `日报 3 true` 以后，**只改第四行**，换成 `limit = '3'`。这次没有任何注解。先预测检查结果，再重跑上面两行。

```mermaid 声明时从 2 推出 number，后来赋值时仍按这个类型检查。
graph TD
  A[let limit = 2] --> B[推断为 number]
  B -->|再给 3| C[通过]
  B -->|再给文字| D[TS2322]
```

检查器根据第一个值推断出这个变量可以装数字，这叫**类型推断**。所以 `3` 可以换成 `4`，给它文字却会在赋值处报错。编辑器里把鼠标放到 `limit` 上，可以看到 `let limit: number`。放到 `title` 上时可能直接显示 `'日报'`，因为这个名字一直指向那段确定的文字。

::: details 终端看起来还是同一行
在文件末尾补上 `console.log(typeof limit)`，重跑 Node。`typeof` 在执行时读出值的种类。错误版本打印 string，去掉引号打印 number。普通的打印不会总把字符串的引号显示出来。
:::

恢复第 4 行。单独把第 2 行的 `let` 改成 `const`。这一次连数字 3 都写不进去，检查器给出 TS2588。看清错误所在那行，再恢复 `let`。决定能否改值和决定能填什么值，是两项不同的约束。

## 把自动重试关掉

另写一段程序，初始允许重试，随后暂停。让检查器阻止你把 `'false'` 填入本来放着 `true` 的变量。最后打印变量及它的 `typeof`。不要给变量手写注解。

::: details 核对开关
应该得到 `false boolean`。如果是 `false string`，试着在末尾加 `if (你的变量名) console.log('会重试')`，换成真实变量名再跑。非空文字即使拼作 false，也会进入这个分支。
:::

上限写成 0 时，`number` 仍然合法。谁来判断这个数能否启动一批任务？
