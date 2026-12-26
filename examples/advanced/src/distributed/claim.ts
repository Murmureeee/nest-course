import { randomUUID } from 'node:crypto'

import { ConflictException, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common'

import { Roles } from '../../../workhub-05/dist/auth/auth.decorators.js'
import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'

@Controller('api/tickets')
export class ClaimController {
  constructor(
    private readonly db: PrismaService,
    private readonly context: TenantContextService,
  ) {}

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('owner', 'admin', 'agent')
  claim(@Param('id', ParseUUIDPipe) ticketId: string) {
    const { tenantId } = this.context.requireTenant()
    const { userId } = this.context.requireUser()
    const eventId = randomUUID()
    return this.db.withTenant(tenantId, async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: { id: ticketId, tenantId, deletedAt: null, status: 'open' },
        data: { status: 'in_progress', assigneeId: userId },
      })
      if (!updated.count) throw new ConflictException('工单不可领取')
      await tx.$executeRaw`
        INSERT INTO outbox (event_id, tenant_id, ticket_id, actor_id)
        VALUES (${eventId}::uuid, ${tenantId}::uuid, ${ticketId}::uuid, ${userId}::uuid)`
      return { eventId }
    })
  }
}
