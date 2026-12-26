import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import type {
  CreateTicketDto,
  ListTicketsCursorQuery,
  ListTicketsOffsetQuery,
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
  createdBy: { select: { id: true, name: true, email: true } },
  assignee: { select: { id: true, name: true, email: true } },
} as const

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  // 方式一：Offset 分页（适合后台常规列表，附带 total 与 totalPages）
  async findAllOffset(tenantId: string, query: ListTicketsOffsetQuery) {
    const where = query.status ? { tenantId, status: query.status } : { tenantId }
    const [total, items] = await this.prisma.$transaction([
      this.prisma.ticket.count({ where }),
      this.prisma.ticket.findMany({
        where,
        select: TICKET_PUBLIC_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ])

    return {
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    }
  }

  // 方式二：从上一页的末条工单继续读取，避免按页码跳过所有前序记录
  async findAllCursor(tenantId: string, query: ListTicketsCursorQuery) {
    const where = query.status ? { tenantId, status: query.status } : { tenantId }
    const rows = await this.prisma.ticket.findMany({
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
  }

  async findOne(tenantId: string, id: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, tenantId },
      select: TICKET_PUBLIC_SELECT,
    })
    if (!ticket) {
      throw new NotFoundException(`在当前租户下找不到编号为 ${id} 的工单`)
    }
    return ticket
  }

  async create(tenantId: string, dto: CreateTicketDto) {
    return this.prisma.$transaction(async (tx) => {
      // 校验创建人属于当前租户
      const creator = await tx.membership.findUnique({
        where: { tenantId_userId: { tenantId, userId: dto.createdById } },
        select: { id: true },
      })
      if (!creator) {
        throw new BadRequestException('创建人不是当前租户成员')
      }

      // 校验处理人也必须属于同一租户，杜绝跨公司指派
      if (dto.assigneeId !== undefined) {
        const assignee = await tx.membership.findUnique({
          where: { tenantId_userId: { tenantId, userId: dto.assigneeId } },
          select: { id: true },
        })
        if (!assignee) {
          throw new BadRequestException('指定的处理人不是当前租户成员')
        }
      }

      return tx.ticket.create({
        data: {
          tenantId,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          status: dto.assigneeId ? 'in_progress' : 'open',
          createdById: dto.createdById,
          assigneeId: dto.assigneeId ?? null,
        },
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  async update(tenantId: string, id: string, dto: UpdateTicketDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.ticket.findFirst({
        where: { id, tenantId },
        select: { id: true, status: true },
      })
      if (!existing) {
        throw new NotFoundException(`在当前租户下找不到编号为 ${id} 的工单`)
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
        where: { id, tenantId },
        data,
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  // 并发安全领取：事务 + 条件更新（WHERE id = ? AND tenant_id = ? AND status = 'open'）
  async claim(tenantId: string, id: string, assigneeId: string) {
    return this.prisma.$transaction(async (tx) => {
      const member = await tx.membership.findUnique({
        where: { tenantId_userId: { tenantId, userId: assigneeId } },
        select: { id: true },
      })
      if (!member) {
        throw new BadRequestException('领取人不是当前租户成员')
      }

      const result = await tx.ticket.updateMany({
        where: { id, tenantId, status: 'open' },
        data: { status: 'in_progress', assigneeId },
      })

      if (result.count === 0) {
        const existing = await tx.ticket.findFirst({
          where: { id, tenantId },
          select: { id: true, status: true },
        })
        if (!existing) {
          throw new NotFoundException(`在当前租户下找不到编号为 ${id} 的工单`)
        }
        throw new ConflictException(`工单当前状态为 ${existing.status}，无法重复领取`)
      }

      return tx.ticket.findUniqueOrThrow({
        where: { id, tenantId },
        select: TICKET_PUBLIC_SELECT,
      })
    })
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const result = await this.prisma.ticket.deleteMany({
      where: { id, tenantId },
    })
    if (result.count === 0) {
      throw new NotFoundException(`在当前租户下找不到编号为 ${id} 的工单`)
    }
  }
}
