// src/tickets/tickets.module.ts
import { Module } from '@nestjs/common'

import { AppConfigService } from '../config/config.service.js'
import { ClaimNotices } from './claim-notices.js'
import { OpenCountService } from './open-count.service.js'
import { OverdueService } from './overdue.service.js'
import { InMemoryTicketNotifier, TICKET_NOTIFIER } from './ticket-notifier.js'
import { TicketsController } from './tickets.controller.js'
import { TicketsService } from './tickets.service.js'

@Module({
  controllers: [TicketsController],
  providers: [
    TicketsService,
    OpenCountService,
    OverdueService,
    {
      provide: TICKET_NOTIFIER,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        config.get('NODE_ENV') === 'test' ? new InMemoryTicketNotifier() : new ClaimNotices(config),
    },
  ],
  exports: [TicketsService, TICKET_NOTIFIER],
})
export class TicketsModule {}
