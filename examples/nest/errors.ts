import { randomUUID } from 'node:crypto'

import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { FastifyReply } from 'fastify'

import { mark } from './access.js'
import { InvalidForm } from './validation.js'

const catalog = new Map<number, string>([
  [400, 'BAD_REQUEST'],
  [401, 'AUTH_REQUIRED'],
  [403, 'PERMISSION_DENIED'],
  [404, 'RESOURCE_NOT_FOUND'],
  [409, 'BOOK_EXISTS'],
  [413, 'CONTENT_TOO_LARGE'],
  [415, 'UNSUPPORTED_MEDIA_TYPE'],
  [422, 'VALIDATION_FAILED'],
])
@Catch()
export class Problems implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    mark('filter')
    const reply = host.switchToHttp().getResponse<FastifyReply>()
    const id = reply.getHeader('x-request-id') ?? randomUUID()
    const failure = error instanceof InvalidForm
    const status = failure ? 422 : error instanceof HttpException ? error.getStatus() : 500
    const code = catalog.get(status) ?? 'INTERNAL_SERVER_ERROR'
    if (status === 401) reply.header('WWW-Authenticate', 'Demo')
    reply.header('X-Request-Id', id)
    void reply
      .status(catalog.has(status) ? status : 500)
      .type('application/problem+json')
      .send({
        type: 'https://example.org/problems/' + code.toLowerCase().replaceAll('_', '-'),
        title: catalog.has(status) ? '请求未能完成' : '内部错误',
        status: catalog.has(status) ? status : 500,
        code,
        requestId: id,
        ...(failure ? { errors: error.errors } : {}),
      })
  }
}
