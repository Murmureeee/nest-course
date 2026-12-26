import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline'

import { makePlan, type Plan } from './plan.ts'

export async function ask(): Promise<Plan | null> {
  const input = createInterface({ input: stdin, output: stdout, crlfDelay: Infinity })
  const lines = input[Symbol.asyncIterator]()
  input.once('SIGINT', () => input.close())
  const read = async (prompt: string) => {
    stdout.write(prompt)
    const line = await lines.next()
    if (line.done) return null
    return line.value.trim()
  }
  try {
    const name = await read('项目名（直接回车取消）> ')
    if (!name) return null
    const preset = await read('预设 minimal / standard [minimal] > ')
    if (preset === null) return null
    const modules = await read('可选 openapi redis bullmq docker，空格分开 [无] > ')
    if (modules === null) return null
    const plan = makePlan(name, preset || 'minimal', modules.split(/\s+/).filter(Boolean))
    stdout.write(JSON.stringify(plan) + '\n')
    const yes = await read('确认选择？[y/N] > ')
    return yes?.toLowerCase() === 'y' ? plan : null
  } finally {
    input.close()
  }
}
