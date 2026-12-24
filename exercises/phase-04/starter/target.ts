import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { NestFastifyApplication } from '@nestjs/platform-fastify'

export interface Event {
  id: string
  step: string
  ms?: number
  actor?: string
}
export type Factory = (write: (event: Event) => void) => Promise<NestFastifyApplication>

// 空白练习有可调用的工厂签名，不提供业务实现。
const unimplemented: Factory = async () => {
  throw new Error('待实现 createApp，按 04.01 亲手初始化 apps/api')
}

export async function target(): Promise<Factory> {
  if (!existsSync('apps/api')) return unimplemented
  if (!existsSync('apps/api/tsconfig.json'))
    throw new Error('已创建 apps/api，请先补齐 tsconfig.json')
  if (!existsSync('apps/api/src/app.ts'))
    throw new Error('请先在 src/app.ts 导出 createApp，再重新编译')
  const path = resolve('apps/api/dist/app.js')
  if (!existsSync(path)) throw new Error('请检查 src/app.ts 和 rootDir，必须生成 dist/app.js')
  const mod: unknown = await import(pathToFileURL(path).href)
  if (
    !mod ||
    typeof mod !== 'object' ||
    !('createApp' in mod) ||
    typeof mod.createApp !== 'function'
  )
    throw new Error('缺少 createApp 命名导出')
  return mod.createApp as Factory
}
