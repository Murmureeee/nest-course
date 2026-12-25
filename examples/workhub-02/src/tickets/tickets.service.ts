import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { UsersService } from '../users/users.service.js'
import { TICKET_NOTIFIER, type TicketNotifier } from './ticket-notifier.js'
import type {
  CreateTicketDto,
  ListTicketsQuery,
  Ticket,
  UpdateTicketDto,
} from './tickets.schema.js'

@Injectable()
export class TicketsService {
  private readonly tickets: Ticket[] = [
    {
      id: '1',
      title: '会议室投影仪无画面',
      description: '3 楼 A 会议室 HDMI 线接入后一直蓝屏',
      priority: 'high',
      status: 'open',
      assigneeId: null,
      createdBy: 'system',
      createdAt: '2026-01-10T09:00:00.000Z',
    },
    {
      id: '2',
      title: '申请开通新员工 VPN',
      description: '新入职研发同事需要访问测试环境',
      priority: 'medium',
      status: 'in_progress',
      assigneeId: '1',
      createdBy: 'system',
      createdAt: '2026-01-10T10:30:00.000Z',
    },
  ]
  private nextId = 3

  constructor(
    private readonly usersService: UsersService,
    @Inject(TICKET_NOTIFIER) private readonly notifier: TicketNotifier,
  ) {}

  findAll(query: ListTicketsQuery) {
    const filtered = query.status
      ? this.tickets.filter((item) => item.status === query.status)
      : this.tickets
    const total = filtered.length
    const start = (query.page - 1) * query.pageSize
    const items = filtered.slice(start, start + query.pageSize)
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

  getStats() {
    const counts = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
    for (const ticket of this.tickets) {
      counts[ticket.status] += 1
    }
    return { total: this.tickets.length, byStatus: counts }
  }

  findOne(id: string): Ticket {
    const ticket = this.tickets.find((item) => item.id === id)
    if (!ticket) {
      throw new NotFoundException(`找不到编号为 ${id} 的工单`)
    }
    return ticket
  }

  create(dto: CreateTicketDto, actorId = 'anonymous'): Ticket {
    if (dto.assigneeId !== undefined && !this.usersService.findById(dto.assigneeId)) {
      throw new BadRequestException(`指定的处理人 ${dto.assigneeId} 不存在`)
    }

    const ticket: Ticket = {
      id: String(this.nextId++),
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      status: dto.assigneeId ? 'in_progress' : 'open',
      assigneeId: dto.assigneeId ?? null,
      createdBy: actorId,
      createdAt: new Date().toISOString(),
    }
    this.tickets.push(ticket)
    this.notifier.notify({ type: 'created', ticketId: ticket.id, actorId })
    return ticket
  }

  update(id: string, dto: UpdateTicketDto): Ticket {
    const ticket = this.findOne(id)
    if (ticket.status === 'closed') {
      throw new ConflictException('已关闭的工单不可再修改')
    }
    if (dto.title !== undefined) ticket.title = dto.title
    if (dto.description !== undefined) ticket.description = dto.description
    if (dto.priority !== undefined) ticket.priority = dto.priority
    if (dto.status !== undefined) ticket.status = dto.status
    return ticket
  }

  claim(id: string, assigneeId: string, actorId = assigneeId): Ticket {
    const ticket = this.findOne(id)
    if (ticket.status !== 'open') {
      throw new ConflictException(`工单 ${id} 当前状态为 ${ticket.status}，无法重复领取`)
    }
    if (!this.usersService.findById(assigneeId)) {
      throw new BadRequestException(`领取人 ${assigneeId} 不存在`)
    }
    ticket.assigneeId = assigneeId
    ticket.status = 'in_progress'
    this.notifier.notify({ type: 'claimed', ticketId: ticket.id, actorId })
    return ticket
  }

  remove(id: string): void {
    const index = this.tickets.findIndex((item) => item.id === id)
    if (index === -1) {
      throw new NotFoundException(`找不到编号为 ${id} 的工单`)
    }
    this.tickets.splice(index, 1)
  }
}
