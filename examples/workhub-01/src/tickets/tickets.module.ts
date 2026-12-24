import { Module } from '@nestjs/common'

import { UsersModule } from '../users/users.module.js'
import { TicketsController } from './tickets.controller.js'
import { TicketsService } from './tickets.service.js'

@Module({
  imports: [UsersModule],
  controllers: [TicketsController],
  providers: [TicketsService],
})
export class TicketsModule {}
