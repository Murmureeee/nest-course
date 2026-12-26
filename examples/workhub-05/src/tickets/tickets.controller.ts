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

import { Roles } from '../auth/auth.decorators.js'
import {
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

@Controller('api/tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findAll(@Query({ schema: ListTicketsQuerySchema }) query: ListTicketsQuery) {
    return this.ticketsService.findAllOffset(query)
  }

  @Get('stats')
  stats() {
    return this.ticketsService.stats()
  }

  @Get('cursor')
  findAllCursor(@Query({ schema: ListTicketsCursorQuerySchema }) query: ListTicketsCursorQuery) {
    return this.ticketsService.findAllCursor(query)
  }

  @Get('open-count')
  openCount() {
    return this.ticketsService.openCount()
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.findOne(id)
  }

  @Post()
  @Roles('owner', 'admin', 'agent', 'member')
  create(@Body({ schema: CreateTicketSchema }) dto: CreateTicketDto) {
    return this.ticketsService.create(dto)
  }

  @Patch(':id')
  @Roles('owner', 'admin', 'agent', 'member')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: UpdateTicketSchema }) dto: UpdateTicketDto,
  ) {
    return this.ticketsService.update(id, dto)
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('owner', 'admin', 'agent')
  claim(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.claim(id)
  }

  @Get(':id/audit')
  @Roles('owner', 'admin')
  audit(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.audit(id)
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles('owner', 'admin')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.ticketsService.remove(id)
  }
}
