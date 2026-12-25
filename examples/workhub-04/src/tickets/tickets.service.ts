import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { TenantContextService } from '../common/tenant-context.js'
import { PrismaService } from '../prisma/prisma.service.js'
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
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  findAll(query: ListTicketsQuery) {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, (tx) =>
      tx.ticket.findMany({
        where: query.status ? { tenantId, status: query.status } : { tenantId },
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
        where: { id, tenantId },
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

    return this.prisma.withTenant(tenantId, (tx) =>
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

    return this.prisma.withTenant(tenantId, async (tx) => {
      const existing = await tx.ticket.findFirst({
        where: { id, tenantId },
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

      return tx.ticket.update({
        where: { id },
        data,
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  claim(id: string) {
    const { tenantId } = this.tenantContext.requireTenant()
    const { userId } = this.tenantContext.requireUser()

    return this.prisma.withTenant(tenantId, async (tx) => {
      const result = await tx.ticket.updateMany({
        where: { id, tenantId, status: 'open' },
        data: { status: 'in_progress', assigneeId: userId },
      })
      if (result.count === 0) {
        const existing = await tx.ticket.findFirst({
          where: { id, tenantId },
          select: { id: true, status: true },
        })
        if (!existing) {
          throw new NotFoundException(`找不到编号为 ${id} 的工单`)
        }
        throw new ConflictException(`工单当前状态为 ${existing.status}，无法重复领取`)
      }
      return tx.ticket.findUniqueOrThrow({
        where: { id },
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  remove(id: string): Promise<void> {
    const { tenantId } = this.tenantContext.requireTenant()
    return this.prisma.withTenant(tenantId, async (tx) => {
      const result = await tx.ticket.deleteMany({
        where: { id, tenantId },
      })
      if (result.count === 0) {
        throw new NotFoundException(`找不到编号为 ${id} 的工单`)
      }
    })
  }
}
