// src/tickets/tickets.module.ts
import { Module } from '@nestjs/common'

import { AppConfigService } from '../config/config.service.js'
import {
  ConsoleTicketNotifier,
  InMemoryTicketNotifier,
  TICKET_NOTIFIER,
} from './ticket-notifier.js'
import { TicketsController } from './tickets.controller.js'
import { TicketsService } from './tickets.service.js'

@Module({
  controllers: [TicketsController],
  providers: [
    TicketsService,
    {
      provide: TICKET_NOTIFIER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        config.get('NODE_ENV') === 'test'
          ? new InMemoryTicketNotifier()
          : new ConsoleTicketNotifier(),
    },
  ],
  exports: [TicketsService, TICKET_NOTIFIER],
})
export class TicketsModule {}
