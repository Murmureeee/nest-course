import { parseArgs } from 'node:util'

export const choices = ['openapi', 'redis', 'bullmq', 'docker'] as const
type Feature = (typeof choices)[number]
export interface Plan {
  name: string
  preset: 'minimal' | 'standard'
  extras: Feature[]
}

export function makePlan(name: string, preset: string, requested: string[]): Plan {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(name) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(name)) {
    throw new Error('请用小写字母开头，后面只用小写字母、数字或短横线，避开系统保留名')
  }
  if (preset !== 'minimal' && preset !== 'standard') {
    throw new Error('预设只能选 minimal 或 standard')
  }
  for (const value of requested) {
    if (!choices.some((item) => item === value)) throw new Error('未知模块 ' + value)
  }
  const extras = choices.filter((item) => requested.includes(item))
  if (extras.includes('bullmq') && !extras.includes('redis')) {
    throw new Error('BullMQ 需要 Redis，请补上 --redis 或移除 --bullmq')
  }
  return { name, preset, extras }
}

export function parseInput(args: string[]) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      preset: { type: 'string' },
      openapi: { type: 'boolean' },
      redis: { type: 'boolean' },
      bullmq: { type: 'boolean' },
      docker: { type: 'boolean' },
      plan: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (positionals.length > 1) throw new Error('一次只创建一个项目，请先进入目标父目录')
  const name = positionals[0]
  const extras = choices.filter((item) => values[item])
  if (!name && (values.preset || extras.length)) throw new Error('缺少项目名，例如 bookmarks')
  return {
    help: values.help,
    preview: values.plan,
    plan: name ? makePlan(name, values.preset ?? 'minimal', extras) : null,
  }
}
