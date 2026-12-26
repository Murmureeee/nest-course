import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

import { createApp } from '../dist/app.js'
import { shutdown } from '../dist/common/shutdown.js'
import { PrismaService } from '../dist/prisma/prisma.service.js'

const app = await createApp()
let signalEntered = () => {}
const entered = new Promise((resolve) => {
  signalEntered = () => resolve(true)
})
app
  .getHttpAdapter()
  .getInstance()
  .get('/slow', async () => {
    signalEntered()
    await delay(1600)
    await app.get(PrismaService).$queryRaw`SELECT 1`
    return { done: true }
  })
await app.listen(0, '127.0.0.1')
const base = await app.getUrl()
const read = (path) => fetch(base + path, { signal: AbortSignal.timeout(5000) })
try {
  for (let i = 0; i < 25; i++) {
    if ((await read('/ready')).ok) break
    await delay(100)
  }
  assert.equal((await read('/ready')).status, 200, '请先启动 PostgreSQL 和 Redis')
  const slow = read('/slow')
  await Promise.race([
    entered,
    slow.then(() => {
      throw new Error('慢请求未进入处理函数')
    }),
  ])
  const closing = shutdown(app)
  assert.equal((await read('/ready')).status, 503)
  assert.equal((await read('/health')).status, 200)
  assert.deepEqual(await (await slow).json(), { done: true })
  await closing
  console.log('已撤销就绪，慢请求执行完查询，服务正常关闭')
} finally {
  if (app.getHttpAdapter().getInstance().server.listening) await app.close()
}
