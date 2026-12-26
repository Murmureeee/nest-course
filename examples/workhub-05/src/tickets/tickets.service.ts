import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { TenantContextService } from '../common/tenant-context.js'
import type { Prisma } from '../generated/prisma/client.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { ClaimNotices } from './claim-notices.js'
import { OpenCountService } from './open-count.service.js'
import type { CreateTicketDto, ListTicketsQuery, UpdateTicketDto } from './tickets.schema.js'

const TICKET_PUBLIC_SELECT = {
  id: true,
  tenantId: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  createdById: true,
  assigneeId: true,
  createdAt: true,
  updatedAt: true,
} as const

@Injectable()
export class TicketsService {
  constructor(
    private readonly notices: ClaimNotices,
    private readonly counts: OpenCountService,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  openCount() {
    return this.counts.read(this.tenantContext.requireTenant().tenantId)
  }

  private async change<T>(tenantId: string, write: (tx: Prisma.TransactionClient) => Promise<T>) {
    const result = await this.prisma.withTenant(tenantId, write)
    await this.counts.invalidate(tenantId)
    return result
  }

  findAll(query: ListTicketsQuery) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.ticket.findMany({
        where: { tenantId, deletedAt: null, ...(query.status && { status: query.status }) },
        select: TICKET_PUBLIC_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit,
      }),
    )
  }

  findOne(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: { id, tenantId, deletedAt: null },
        select: TICKET_PUBLIC_SELECT,
      })
      if (!ticket) {
        throw new NotFoundException(`找不到编号为 ${id} 的工单`)
      }
      return ticket
    })
  }

  create(dto: CreateTicketDto) {
    const { tenantId } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()

    return this.change(tenantId, (tx) =>
      tx.ticket.create({
        data: {
          tenantId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          status: 'open',
          createdById: userId,
        },
        select: TICKET_PUBLIC_SELECT,
      }),
    )
  }

  update(id: string, dto: UpdateTicketDto) {
    const { tenantId, role } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()

    return this.change(tenantId, async (tx) => {
      const existing = await tx.ticket.findFirst({
        where: { id, tenantId, deletedAt: null },
        select: { id: true, status: true, createdById: true },
      })
      if (!existing) {
        throw new NotFoundException(`找不到编号为 ${id} 的工单`)
      }

      // 资源归属检查（ABAC / Ownership）：普通 member 只能修改自己创建的工单
      if (role === 'member' && existing.createdById !== userId) {
        throw new ForbiddenException('普通成员只能修改自己创建的工单')
      }
      if (existing.status === 'closed') {
        throw new ConflictException('已关闭的工单不可再修改')
      }

      const data: {
        title?: string
        description?: string
        priority?: NonNullable<UpdateTicketDto['priority']>
        status?: NonNullable<UpdateTicketDto['status']>
      } = {}
      if (dto.title !== undefined) data.title = dto.title
      if (dto.description !== undefined) data.description = dto.description
      if (dto.priority !== undefined) data.priority = dto.priority
      if (dto.status !== undefined) data.status = dto.status

      const changed = await tx.ticket.updateMany({
        where: { id, tenantId, deletedAt: null, status: existing.status },
        data,
      })
      if (!changed.count) throw new ConflictException('工单已变化，请刷新后重试')
      return tx.ticket.findUniqueOrThrow({
        where: { id, tenantId, deletedAt: null },
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  async claim(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()

    const ticket = await this.change(tenantId, async (tx) => {
      const result = await tx.ticket.updateMany({
        where: { id, tenantId, deletedAt: null, status: 'open' },
        data: { status: 'in_progress', assigneeId: userId },
      })
      if (result.count === 0) {
        const existing = await tx.ticket.findFirst({
          where: { id, tenantId, deletedAt: null },
          select: { id: true, status: true },
        })
        if (!existing) {
          throw new NotFoundException(`找不到编号为 ${id} 的工单`)
        }
        throw new ConflictException({
          code: 'TICKET_NOT_OPEN',
          message: `工单当前状态为 ${existing.status}，无法重复领取`,
        })
      }
      return tx.ticket.findUniqueOrThrow({
        where: { id, tenantId, deletedAt: null },
        select: TICKET_PUBLIC_SELECT,
      })
    })
    await this.notices.enqueue({ tenantId, ticketId: id, userId })
    return ticket
  }

  remove(id: string): Promise<void> {
    const { tenantId } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()
    return this.change(tenantId, async (tx) => {
      const result = await tx.ticket.updateMany({
        where: { id, tenantId, deletedAt: null },
        data: { deletedAt: new Date() },
      })
      if (!result.count) throw new NotFoundException('找不到工单')
      await tx.auditEvent.create({
        data: { tenantId, ticketId: id, actorId: userId, action: 'ticket.deleted' },
      })
    })
  }

  audit(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.auditEvent.findMany({
        where: { tenantId, ticketId: id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    )
  }
}
