import { type DynamicModule, Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'

import { AppController } from './app.controller.js'
import { HttpExceptionFilter } from './common/http-exception.filter.js'
import { AppConfigModule } from './config/config.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { TenantsModule } from './tenants/tenants.module.js'
import { TicketsModule } from './tickets/tickets.module.js'
import { UsersModule } from './users/users.module.js'

export interface AppModuleOptions {
  env?: Record<string, string | undefined>
}

@Module({})
export class AppModule {
  static register(options: AppModuleOptions = {}): DynamicModule {
    return {
      module: AppModule,
      imports: [
        AppConfigModule.forRoot(options.env ?? process.env),
        PrismaModule,
        UsersModule,
        TenantsModule,
        TicketsModule,
      ],
      controllers: [AppController],
      providers: [{ provide: APP_FILTER, useClass: HttpExceptionFilter }],
    }
  }
}
