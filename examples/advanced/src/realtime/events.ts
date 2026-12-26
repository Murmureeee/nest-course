import { Controller, Headers, Param, ParseUUIDPipe, Sse, type MessageEvent } from '@nestjs/common'
import { concatMap, filter, map, type Observable, startWith, takeUntil, timer } from 'rxjs'

import { TokenService } from '../../../workhub-05/dist/auth/token.service.js'
import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'
import { Changes } from './board.js'

@Controller('api/tickets')
export class Events {
  constructor(
    private readonly context: TenantContextService,
    private readonly changes: Changes,
    private readonly db: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  @Sse(':id/events')
  stream(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('authorization') authorization: string,
  ): Observable<MessageEvent> {
    const { tenantId } = this.context.requireTenant()
    return this.changes.watch(tenantId, id).pipe(
      concatMap(() => this.stillAllowed(authorization, tenantId)),
      filter(Boolean),
      map(() => ({ data: { type: 'ticket.claimed', ticketId: id } })),
      startWith({ data: { type: 'ready' } }),
      takeUntil(timer(60_000)),
    )
  }

  private async stillAllowed(authorization: string, tenantId: string) {
    try {
      const { userId } = await this.tokens.verifyAccessToken(authorization.slice(7))
      const member = await this.db.membership.findUnique({
        where: { tenantId_userId: { tenantId, userId } },
      })
      return member !== null
    } catch {
      return false
    }
  }
}
