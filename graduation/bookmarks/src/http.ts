import { STATUS_CODES } from 'node:http'

import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'

@Catch()
export class ProblemFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp()
    const requestId = http.getRequest<FastifyRequest>().id
    const status = error instanceof HttpException ? error.getStatus() : 500
    const detail = error instanceof HttpException && status < 500 ? error.message : '服务暂时不可用'
    void http.getResponse<FastifyReply>().status(status).type('application/problem+json').send({
      type: 'about:blank',
      title: STATUS_CODES[status],
      status,
      detail,
      requestId,
    })
  }
}

export function recordRequests(server: FastifyInstance) {
  server.addHook('onRequest', async (req, reply) => {
    reply.header('X-Request-Id', req.id)
  })
  server.addHook('onResponse', async (req, reply) => {
    req.log.info({
      method: req.method,
      route: req.routeOptions.url,
      status: reply.statusCode,
      durationMs: Math.round(reply.elapsedTime),
    })
  })
}
