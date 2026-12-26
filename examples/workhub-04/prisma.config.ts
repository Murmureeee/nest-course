import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'

import { defineConfig } from 'prisma/config'

// 生成客户端可以离线进行。迁移必须使用当前工程的显式连接串。
if (existsSync('.env')) loadEnvFile('.env')
const url = process.env['DATABASE_URL']

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'pnpm run db:seed',
  },
  ...(url ? { datasource: { url } } : {}),
})
