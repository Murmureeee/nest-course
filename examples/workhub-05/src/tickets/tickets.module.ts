import { Module } from '@nestjs/common'

import { ClaimNotices } from './claim-notices.js'
import { OpenCountService } from './open-count.service.js'
import { OverdueService } from './overdue.service.js'
import { TicketsController } from './tickets.controller.js'
import { TicketsService } from './tickets.service.js'

@Module({
  controllers: [TicketsController],
  providers: [TicketsService, OpenCountService, ClaimNotices, OverdueService],
})
export class TicketsModule {}
