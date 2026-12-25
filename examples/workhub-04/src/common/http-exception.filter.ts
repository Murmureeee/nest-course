import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const request = http.getRequest<FastifyRequest>()
    const reply = http.getResponse<FastifyReply>()

    const headerId = reply.getHeader('x-request-id') ?? request.headers['x-request-id']
    const requestId = typeof headerId === 'string' ? headerId : 'unknown'

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
    let error = 'Internal Server Error'
    let message: string | string[] = '服务器内部错误，请凭 requestId 联系排查'

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus()
      const response = exception.getResponse()
      if (typeof response === 'string') {
        message = response
        error = exception.name
      } else if (typeof response === 'object' && response !== null) {
        const body = response as Record<string, unknown>
        error = typeof body['error'] === 'string' ? body['error'] : exception.name
        if (typeof body['message'] === 'string' || Array.isArray(body['message'])) {
          message = body['message'] as string | string[]
        } else {
          message = exception.message
        }
      }
    }

    reply.header('X-Request-Id', requestId)
    void reply.status(statusCode).send({
      statusCode,
      error,
      message,
      path: request.url,
      requestId,
      timestamp: new Date().toISOString(),
    })
  }
}
