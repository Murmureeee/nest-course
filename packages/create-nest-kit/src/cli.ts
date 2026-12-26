#!/usr/bin/env node
import { ask } from './ask.ts'
import { assemble } from './assemble.ts'
import { parseInput } from './plan.ts'
import { writeProject } from './render.ts'

async function main() {
  const input = parseInput(process.argv.slice(2))
  if (input.help) {
    console.log(
      'create-nest-kit [项目名] [--preset minimal|standard] [--openapi] [--redis] [--bullmq] [--docker] [--plan]',
    )
    return
  }
  const plan = input.plan ?? (await ask())
  if (!plan) {
    console.log('已取消，没有写文件')
    process.exitCode = 130
    return
  }
  if (input.preview) {
    console.log(JSON.stringify(plan))
    return
  }

  const files = await assemble(plan)
  const dir = await writeProject(plan.name, files)
  console.log('文件已生成', dir)
  console.log('进入项目，按 README.md 准备环境，再执行 pnpm install。安装中断可以在原目录重试。')
}

try {
  await main()
} catch (error) {
  console.error(error instanceof Error ? error.message : '生成失败')
  process.exitCode = 1
}
