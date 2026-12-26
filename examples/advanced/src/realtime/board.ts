import {
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import { filter, firstValueFrom, merge, Subject, timer } from 'rxjs'

import { Roles } from '../../../workhub-05/dist/auth/auth.decorators.js'
import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'
import { Gateway } from './gateway.js'

@Injectable()
export class Changes {
  private readonly events = new Subject<{ tenantId: string; ticketId: string }>()

  watch(tenantId: string, ticketId: string) {
    return this.events.pipe(filter((e) => e.tenantId === tenantId && e.ticketId === ticketId))
  }

  claimed(tenantId: string, ticketId: string) {
    this.events.next({ tenantId, ticketId })
  }
}

@Controller('api/tickets')
export class Board {
  constructor(
    private readonly context: TenantContextService,
    private readonly db: PrismaService,
    private readonly changes: Changes,
    private readonly gateway: Gateway,
  ) {}

  @Get(':id')
  async read(@Param('id', ParseUUIDPipe) id: string) {
    const { tenantId } = this.context.requireTenant()
    const ticket = await this.db.withTenant(tenantId, (tx) =>
      tx.ticket.findFirst({ where: { id, tenantId, deletedAt: null }, select: { status: true } }),
    )
    if (!ticket) throw new NotFoundException()
    return ticket
  }

  @Get(':id/wait')
  async wait(@Param('id', ParseUUIDPipe) id: string) {
    const { tenantId } = this.context.requireTenant()
    // 先订阅，再查现状。两步之间恰好有人领取，也不会错过这次变化。
    const changed = firstValueFrom(merge(this.changes.watch(tenantId, id), timer(1200)))
    const ticket = await this.read(id)
    if (ticket.status !== 'open') return ticket
    await changed
    return this.read(id)
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('owner', 'admin', 'agent')
  async claim(@Param('id', ParseUUIDPipe) id: string) {
    const { tenantId } = this.context.requireTenant()
    const { userId } = this.context.requireUser()
    const result = await this.db.withTenant(tenantId, (tx) =>
      tx.ticket.updateMany({
        where: { id, tenantId, deletedAt: null, status: 'open', assigneeId: null },
        data: { status: 'in_progress', assigneeId: userId },
      }),
    )
    if (result.count !== 1) throw new ConflictException('工单不可领取')
    this.changes.claimed(tenantId, id)
    await this.gateway.claimed(tenantId, id)
    return { status: 'in_progress' }
  }
}
