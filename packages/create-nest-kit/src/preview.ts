import { ask } from './ask.ts'
import { parseInput } from './plan.ts'

try {
  const input = parseInput(process.argv.slice(2))
  const plan = input.plan ?? (await ask())
  if (plan) console.log(JSON.stringify(plan))
  else {
    console.log('已取消，没有写文件')
    process.exitCode = 130
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : '无法生成计划')
  process.exitCode = 1
}
