import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
  Optional,
  RequestTimeoutException,
} from '@nestjs/common'
import type { FastifyRequest } from 'fastify'
import { catchError, finalize, type Observable, throwError, timeout, TimeoutError } from 'rxjs'

import { AppConfigService } from '../config/config.service.js'

export interface RequestLog {
  requestId: string
  method: string
  url: string
  ms: number
}

export const REQUEST_LOGGER = Symbol('REQUEST_LOGGER')
export type RequestLogger = (entry: RequestLog) => void

@Injectable()
export class LoggingTimeoutInterceptor implements NestInterceptor {
  constructor(
    private readonly config: AppConfigService,
    @Optional() @Inject(REQUEST_LOGGER) private readonly log?: RequestLogger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<FastifyRequest>()
    const requestId =
      typeof request.headers['x-request-id'] === 'string' ? request.headers['x-request-id'] : 'none'
    const startedAt = performance.now()
    const limitMs = this.config.get('REQUEST_TIMEOUT_MS')

    return next.handle().pipe(
      timeout(limitMs),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError(() => new RequestTimeoutException(`请求处理超过 ${limitMs}ms`))
        }
        return throwError(() => error)
      }),
      finalize(() => {
        const ms = Number((performance.now() - startedAt).toFixed(2))
        this.log?.({
          requestId,
          method: request.method,
          url: request.routeOptions.url ?? 'unknown',
          ms,
        })
      }),
    )
  }
}
