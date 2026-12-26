import { z } from 'zod'

import { createApp } from './app.js'

const env = z
  .object({
    HOST: z.string().trim().min(1).default('127.0.0.1'),
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
  })
  .parse(process.env)

const app = await createApp()
app.enableShutdownHooks()
await app.listen(env.PORT, env.HOST)
console.log('listening', await app.getUrl())
