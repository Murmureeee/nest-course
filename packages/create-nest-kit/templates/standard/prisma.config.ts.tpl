import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'

import { defineConfig } from 'prisma/config'

if (existsSync('.env')) loadEnvFile('.env')
const url = process.env['DATABASE_URL']
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  ...(url ? { datasource: { url } } : {}),
})
