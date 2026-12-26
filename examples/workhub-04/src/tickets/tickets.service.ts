import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { z } from 'zod'

import { TenantContextService } from '../common/tenant-context.js'
import type { Prisma } from '../generated/prisma/client.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { TICKET_NOTIFIER, type TicketNotifier } from './ticket-notifier.js'
import type {
  CreateTicketDto,
  ListTicketsCursorQuery,
  ListTicketsQuery,
  UpdateTicketDto,
} from './tickets.schema.js'

const TICKET_PUBLIC_SELECT = {
  id: true,
  tenantId: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  createdById: true,
  assigneeId: true,
  createdBy: { select: { id: true, name: true } },
  assignee: { select: { id: true, name: true } },
} as const

@Injectable()
export class TicketsService {
  constructor(
    @Inject(TICKET_NOTIFIER) private readonly notifier: TicketNotifier,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  private async requireMember(tx: Prisma.TransactionClient, tenantId: string, userId: string) {
    if (!z.uuid().safeParse(userId).success) {
      throw new BadRequestException('请提供有效的成员编号')
    }
    const member = await tx.membership.findUnique({
      where: { tenantId_userId: { tenantId, userId } },
      select: { id: true },
    })
    if (!member) throw new BadRequestException('指定的用户不是当前公司的成员')
  }

  async create(dto: CreateTicketDto) {
    const { tenantId, role } = this.tenantContext.requireTenant()
    const { userId: actorId } = this.tenantContext.requireUser()
    if (role === 'member' && dto.assigneeId) {
      throw new ForbiddenException('普通成员不能指派工单')
    }
    const ticket = await this.prisma.withTenant(tenantId, async (tx) => {
      if (dto.assigneeId) await this.requireMember(tx, tenantId, dto.assigneeId)
      return tx.ticket.create({
        data: {
          tenantId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          status: dto.assigneeId ? 'in_progress' : 'open',
          createdById: actorId,
          assigneeId: dto.assigneeId ?? null,
        },
        select: TICKET_PUBLIC_SELECT,
      })
    })
    this.notifier.notify({ type: 'created', ticketId: ticket.id, actorId })
    return ticket
  }

  async update(id: string, dto: UpdateTicketDto) {
    const { tenantId, role } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()
    return this.prisma.withTenant(tenantId, async (tx) => {
      if (role === 'member') {
        const row = await tx.ticket.findFirst({
          where: { tenantId, id },
          select: { createdById: true },
        })
        if (!row) throw new NotFoundException('在这家公司找不到工单')
        if (row.createdById !== userId) {
          throw new ForbiddenException('普通成员只能修改自己创建的工单')
        }
        if (dto.priority !== undefined || dto.status !== undefined) {
          throw new ForbiddenException('普通成员只能修改标题和描述')
        }
      }
      const data: Prisma.TicketUpdateManyMutationInput = {}
      if (dto.title !== undefined) data.title = dto.title
      if (dto.description !== undefined) data.description = dto.description
      if (dto.priority !== undefined) data.priority = dto.priority
      if (dto.status !== undefined) data.status = dto.status
      const result = await tx.ticket.updateMany({
        where: { tenantId, id, status: { not: 'closed' } },
        data,
      })
      if (result.count === 0) {
        const row = await tx.ticket.findFirst({ where: { tenantId, id }, select: { id: true } })
        if (!row) throw new NotFoundException('在这家公司找不到工单')
        throw new ConflictException('已关闭的工单不可再修改')
      }
      return tx.ticket.findUniqueOrThrow({
        where: { id, tenantId },
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  async remove(id: string): Promise<void> {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const result = await tx.ticket.deleteMany({
        where: { id, tenantId },
      })
      if (result.count === 0) {
        throw new NotFoundException(`在当前租户下找不到编号为 ${id} 的工单`)
      }
    })
  }

  async claim(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()
    const ticket = await this.prisma.withTenant(tenantId, async (tx) => {
      const result = await tx.ticket.updateMany({
        where: { id, tenantId, status: 'open' },
        data: { status: 'in_progress', assigneeId: userId },
      })

      if (result.count === 0) {
        const row = await tx.ticket.findFirst({
          where: { id, tenantId },
          select: { status: true },
        })
        if (!row) throw new NotFoundException('在这家公司找不到工单')
        throw new ConflictException(`工单当前状态为 ${row.status}，无法重复领取`)
      }

      return tx.ticket.findUniqueOrThrow({
        where: { id, tenantId },
        select: TICKET_PUBLIC_SELECT,
      })
    })
    this.notifier.notify({ type: 'claimed', ticketId: id, actorId: userId })
    return ticket
  }

  async findAllOffset(query: ListTicketsQuery) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where = query.status ? { tenantId, status: query.status } : { tenantId }
      const total = await tx.ticket.count({ where })
      const items = await tx.ticket.findMany({
        where,
        select: TICKET_PUBLIC_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      })
      return {
        items,
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          total,
          totalPages: Math.ceil(total / query.pageSize),
        },
      }
    })
  }

  async stats() {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const rows = await tx.ticket.groupBy({
        by: ['status'],
        where: { tenantId },
        _count: { _all: true },
      })
      const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
      let total = 0
      for (const row of rows) {
        byStatus[row.status] = row._count._all
        total += row._count._all
      }
      return { total, byStatus }
    })
  }

  async findAllCursor(query: ListTicketsCursorQuery) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const where = query.status ? { tenantId, status: query.status } : { tenantId }
      if (query.cursor) {
        const anchor = await tx.ticket.findFirst({
          where: { ...where, id: query.cursor },
          select: { id: true },
        })
        if (!anchor) throw new BadRequestException('游标不属于当前列表')
      }
      const rows = await tx.ticket.findMany({
        where,
        select: TICKET_PUBLIC_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      })

      const hasMore = rows.length > query.limit
      const items = hasMore ? rows.slice(0, query.limit) : rows
      const nextCursor = hasMore ? (items.at(-1)?.id ?? null) : null

      return { items, nextCursor, hasMore }
    })
  }

  async findOne(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: { tenantId, id },
        select: TICKET_PUBLIC_SELECT,
      })
      if (!ticket) throw new NotFoundException('在这家公司找不到工单')
      return ticket
    })
  }
}
