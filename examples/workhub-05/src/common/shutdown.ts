import { setTimeout as delay } from 'node:timers/promises'

import type { NestFastifyApplication } from '@nestjs/platform-fastify'

import { OverdueService } from '../tickets/overdue.service.js'
import { log } from './log.js'
import { Readiness } from './readiness.js'

export async function shutdown(app: NestFastifyApplication) {
  const ready = app.get(Readiness)
  if (ready.draining) return
  ready.draining = true
  log.info({ event: 'draining' })

  await Promise.all([delay(1000), app.get(OverdueService).stop()])
  const server = app.getHttpAdapter().getInstance().server
  await new Promise<void>((resolve) => {
    // 请求发完响应后，原本忙碌的 keep-alive 连接也会变空闲。
    const timer = setInterval(() => server.closeIdleConnections(), 100)
    server.close(() => {
      clearInterval(timer)
      resolve()
    })
  })
  log.info({ event: 'http.closed' })

  await app.close()
  log.info({ event: 'resources.closed' })
}
