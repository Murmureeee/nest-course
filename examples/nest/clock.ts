import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common'
import { finalize, tap } from 'rxjs'

import { mark } from './access.js'

export class Clock implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler<unknown>) {
    mark('start')
    const start = performance.now()
    return next.handle().pipe(
      tap({ next: () => mark('value'), error: () => mark('error') }),
      finalize(() => mark('end', performance.now() - start)),
    )
  }
}
