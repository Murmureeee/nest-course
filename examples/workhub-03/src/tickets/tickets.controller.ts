import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
  Patch,
  Delete,
  HttpCode,
  Query,
} from '@nestjs/common'

import { CurrentActor, type RequestActor } from '../common/current-actor.decorator.js'
import { Roles } from '../common/roles.decorator.js'
import {
  type ClaimTicketDto,
  ClaimTicketSchema,
  type CreateTicketDto,
  CreateTicketSchema,
  type ListTicketsCursorQuery,
  ListTicketsCursorQuerySchema,
  type ListTicketsQuery,
  ListTicketsQuerySchema,
  type UpdateTicketDto,
  UpdateTicketSchema,
} from './tickets.schema.js'
import { TicketsService } from './tickets.service.js'

@Controller('api/tenants/:tenantId/tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @Roles('member', 'agent', 'admin')
  create(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body({ schema: CreateTicketSchema }) dto: CreateTicketDto,
    @CurrentActor() actor: RequestActor,
  ) {
    return this.ticketsService.create(tenantId, dto, actor.id)
  }

  @Patch(':id')
  @Roles('agent', 'admin')
  update(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: UpdateTicketSchema }) dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(tenantId, id, dto)
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles('admin')
  remove(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ticketsService.remove(tenantId, id)
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('agent', 'admin')
  claim(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: ClaimTicketSchema }) dto: ClaimTicketDto,
    @CurrentActor() actor: RequestActor,
  ) {
    return this.ticketsService.claim(tenantId, id, dto.assigneeId, actor.id)
  }

  @Get()
  findAll(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query({ schema: ListTicketsQuerySchema }) query: ListTicketsQuery,
  ) {
    return this.ticketsService.findAllOffset(tenantId, query)
  }

  @Get('stats')
  stats(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.ticketsService.stats(tenantId)
  }

  @Get('cursor')
  findAllCursor(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query({ schema: ListTicketsCursorQuerySchema }) query: ListTicketsCursorQuery,
  ) {
    return this.ticketsService.findAllCursor(tenantId, query)
  }

  @Get(':id')
  findOne(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ticketsService.findOne(tenantId, id)
  }
}
