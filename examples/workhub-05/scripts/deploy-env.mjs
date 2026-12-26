import { randomBytes } from 'node:crypto'
import { writeFile } from 'node:fs/promises'

const secret = () => randomBytes(32).toString('hex')
await writeFile(
  '.env.deploy',
  [
    'DB_PASSWORD=' + secret(),
    'APP_PASSWORD=' + secret(),
    'JWT_SECRET=' + secret(),
    'API_PORT=3005',
    '',
  ].join('\n'),
  { flag: 'wx', mode: 0o600 },
)
console.log('已生成本机部署配置 .env.deploy，请保留并排除在 Git 之外')
