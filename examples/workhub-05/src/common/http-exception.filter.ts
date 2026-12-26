import { randomUUID } from 'node:crypto'
import { STATUS_CODES } from 'node:http'

import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const req = http.getRequest<FastifyRequest>()
    const reply = http.getResponse<FastifyReply>()
    const incoming = req.headers['x-request-id']
    const requestId = typeof incoming === 'string' ? incoming : randomUUID()
    const status = error instanceof HttpException ? error.getStatus() : 500
    const body = error instanceof HttpException ? error.getResponse() : null
    const message = typeof body === 'object' && body && 'message' in body ? body.message : body
    const conflict =
      typeof body === 'object' && body && 'code' in body && body.code === 'TICKET_NOT_OPEN'

    const detail =
      status >= 500
        ? '服务暂时不可用，请凭 requestId 联系排查'
        : Array.isArray(message)
          ? message.map(String).join('，')
          : typeof message === 'string'
            ? message
            : '请检查请求'

    void reply
      .header('X-Request-Id', requestId)
      .type('application/problem+json')
      .status(status)
      .send({
        type: conflict ? 'https://workhub.example/problems/ticket-not-open' : 'about:blank',
        title: conflict ? '工单不可领取' : STATUS_CODES[status],
        status,
        detail,
        instance: '/requests/' + encodeURIComponent(requestId),
        requestId,
      })
  }
}
