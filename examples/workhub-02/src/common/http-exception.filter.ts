import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'

interface ErrorPayload {
  statusCode: number
  error: string
  message: string | string[]
  path: string
  requestId: string
  timestamp: string
}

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
        if (typeof body['error'] === 'string') error = body['error']
        else error = exception.name
        const detail = body['message']
        if (typeof detail === 'string') {
          message = detail
        } else if (Array.isArray(detail) && detail.every((item) => typeof item === 'string')) {
          message = detail
        } else {
          message = exception.message
        }
      }
    } else {
      console.error({ requestId, type: exception instanceof Error ? exception.name : 'unknown' })
    }

    const payload: ErrorPayload = {
      statusCode,
      error,
      message,
      path: request.url,
      requestId,
      timestamp: new Date().toISOString(),
    }

    reply.header('X-Request-Id', requestId)
    void reply.status(statusCode).send(payload)
  }
}
