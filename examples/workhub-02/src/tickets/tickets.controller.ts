import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'

import { CurrentActor, type RequestActor } from '../common/current-actor.decorator.js'
import { PositiveIdPipe } from '../common/positive-id.pipe.js'
import { Roles } from '../common/roles.decorator.js'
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

  @Get('stats')
  getStats() {
    return this.ticketsService.getStats()
  }

  @Get(':id')
  findOne(@Param('id', PositiveIdPipe) id: string) {
    return this.ticketsService.findOne(id)
  }

  @Post()
  @Roles('member', 'agent', 'admin')
  create(
    @Body({ schema: CreateTicketSchema }) dto: CreateTicketDto,
    @CurrentActor() actor: RequestActor,
  ) {
    return this.ticketsService.create(dto, actor.id)
  }

  @Patch(':id')
  @Roles('agent', 'admin')
  update(
    @Param('id', PositiveIdPipe) id: string,
    @Body({ schema: UpdateTicketSchema }) dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(id, dto)
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('agent', 'admin')
  claim(
    @Param('id', PositiveIdPipe) id: string,
    @Body({ schema: ClaimTicketSchema }) dto: ClaimTicketDto,
    @CurrentActor() actor: RequestActor,
  ) {
    return this.ticketsService.claim(id, dto.assigneeId, actor.id)
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles('admin')
  remove(@Param('id', PositiveIdPipe) id: string) {
    this.ticketsService.remove(id)
  }
}
