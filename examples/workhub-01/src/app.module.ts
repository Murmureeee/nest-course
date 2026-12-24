import { Module } from '@nestjs/common'

import { AppController } from './app.controller.js'
import { TicketsModule } from './tickets/tickets.module.js'
import { UsersModule } from './users/users.module.js'

@Module({
  imports: [UsersModule, TicketsModule],
  controllers: [AppController],
})
export class AppModule {}
