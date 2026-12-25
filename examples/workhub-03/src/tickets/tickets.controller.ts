import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common'

import {
  type ClaimTicketDto,
  ClaimTicketSchema,
  type CreateTicketDto,
  CreateTicketSchema,
  type ListTicketsCursorQuery,
  ListTicketsCursorQuerySchema,
  type ListTicketsOffsetQuery,
  ListTicketsOffsetQuerySchema,
  type UpdateTicketDto,
  UpdateTicketSchema,
} from './tickets.schema.js'
import { TicketsService } from './tickets.service.js'

@Controller('api/tenants/:tenantId/tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findAllOffset(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query({ schema: ListTicketsOffsetQuerySchema }) query: ListTicketsOffsetQuery,
  ) {
    return this.ticketsService.findAllOffset(tenantId, query)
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

  @Post()
  create(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body({ schema: CreateTicketSchema }) dto: CreateTicketDto,
  ) {
    return this.ticketsService.create(tenantId, dto)
  }

  @Patch(':id')
  update(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: UpdateTicketSchema }) dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(tenantId, id, dto)
  }

  @Post(':id/claim')
  @HttpCode(200)
  claim(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: ClaimTicketSchema }) dto: ClaimTicketDto,
  ) {
    return this.ticketsService.claim(tenantId, id, dto.assigneeId)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ticketsService.remove(tenantId, id)
  }
}
