import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'
import { type Change, type Command, RuleError, type State, type Store } from './review.js'

@Injectable()
export class PrismaStore implements Store {
  constructor(private readonly db: PrismaService) {}

  apply(command: Command, choose: (state: State) => Change) {
    const { tenantId, ticketId, actorId } = command
    return this.db.withTenant(tenantId, async (tx) => {
      // 先锁住同一张工单。审批、领取两条路径都在拿到锁以后读审批记录。
      const [ticket] = await tx.$queryRaw<{ open: boolean }[]>`
        SELECT status = 'open' AND assignee_id IS NULL AS open
        FROM tickets
        WHERE tenant_id = ${tenantId}::uuid AND id = ${ticketId}::uuid AND deleted_at IS NULL
        FOR UPDATE`
      if (!ticket) throw new NotFoundException()
      const approval = await tx.auditEvent.findFirst({
        where: { tenantId, ticketId, action: 'review.approved' },
      })
      const change = choose({ open: ticket.open, approved: approval !== null })
      if (change === 'claimed') {
        const { count } = await tx.ticket.updateMany({
          where: { tenantId, id: ticketId, status: 'open', assigneeId: null, deletedAt: null },
          data: { status: 'in_progress', assigneeId: actorId },
        })
        if (count !== 1) throw new RuleError('领取冲突')
      }
      await tx.auditEvent.create({
        data: { tenantId, ticketId, actorId, action: 'review.' + change },
      })
      return change
    })
  }
}
