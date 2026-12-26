import type { FastifyInstance } from 'fastify'
import { pino } from 'pino'

export const log = pino({
  redact: {
    paths: ['authorization', 'password', 'accessToken', 'refreshToken'],
    censor: '[已隐藏]',
  },
})

export function recordRequests(server: FastifyInstance) {
  server.addHook('onResponse', async (request, reply) => {
    log.info({
      event: 'http',
      requestId: request.headers['x-request-id'],
      method: request.method,
      route: request.routeOptions.url,
      status: reply.statusCode,
      durationMs: Math.round(reply.elapsedTime),
      authorization: request.headers.authorization,
    })
  })
}
