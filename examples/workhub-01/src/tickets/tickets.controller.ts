import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'

import {
  type ClaimTicketDto,
  ClaimTicketSchema,
  type CreateTicketDto,
  CreateTicketSchema,
  type ListTicketsQuery,
  ListTicketsQuerySchema,
  type UpdateTicketDto,
  UpdateTicketSchema,
} from './tickets.schema.js'
import { TicketsService } from './tickets.service.js'

@Controller('api/tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findAll(@Query({ schema: ListTicketsQuerySchema }) query: ListTicketsQuery) {
    return this.ticketsService.findAll(query)
  }

  // Fastify 优先匹配静态路由。把 stats 写在前面也方便移植到按声明顺序匹配的路由器。
  @Get('stats')
  getStats() {
    return this.ticketsService.getStats()
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id)
  }

  @Post()
  create(@Body({ schema: CreateTicketSchema }) dto: CreateTicketDto) {
    return this.ticketsService.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body({ schema: UpdateTicketSchema }) dto: UpdateTicketDto) {
    return this.ticketsService.update(id, dto)
  }

  @Post(':id/claim')
  @HttpCode(200)
  claim(@Param('id') id: string, @Body({ schema: ClaimTicketSchema }) dto: ClaimTicketDto) {
    return this.ticketsService.claim(id, dto.assigneeId)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    this.ticketsService.remove(id)
  }
}
