import { type DynamicModule, Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'

import { AppController } from './app.controller.js'
import { HttpExceptionFilter } from './common/http-exception.filter.js'
import {
  LoggingTimeoutInterceptor,
  REQUEST_LOGGER,
  type RequestLogger,
} from './common/logging-timeout.interceptor.js'
import { RolesGuard } from './common/roles.guard.js'
import { AppConfigModule } from './config/config.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { TenantsModule } from './tenants/tenants.module.js'
import { TicketsModule } from './tickets/tickets.module.js'
import { UsersModule } from './users/users.module.js'

export interface AppModuleOptions {
  env?: Record<string, string | undefined>
  logger?: RequestLogger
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
      providers: [
        { provide: REQUEST_LOGGER, useValue: options.logger ?? console.log },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_INTERCEPTOR, useClass: LoggingTimeoutInterceptor },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }
  }
}
