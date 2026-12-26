import { writeFile } from 'node:fs/promises'

const { APP_DATABASE_URL, JWT_SECRET, REDIS_PORT } = process.env
if (!APP_DATABASE_URL || !JWT_SECRET || !REDIS_PORT) throw new Error('请先准备好 .env')
await writeFile(
  '.env.local',
  [
    'DATABASE_URL=' + APP_DATABASE_URL,
    'JWT_SECRET=' + JWT_SECRET,
    'REDIS_PORT=' + REDIS_PORT,
    'PORT=' + (process.env.PORT ?? '3000'),
    'WORKER_ENABLED=true',
    '',
  ].join('\n'),
  { flag: 'wx', mode: 0o600 },
)
console.log('已创建 .env.local，应用使用 workhub_app 连接')
