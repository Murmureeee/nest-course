import { type DynamicModule, Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'

import { AppController } from './app.controller.js'
import { AuthModule } from './auth/auth.module.js'
import { JwtAuthGuard } from './auth/jwt-auth.guard.js'
import { RolesGuard } from './auth/roles.guard.js'
import { TenantGuard } from './auth/tenant.guard.js'
import { RequestContextModule } from './common/context.module.js'
import { HttpExceptionFilter } from './common/http-exception.filter.js'
import {
  LoggingTimeoutInterceptor,
  REQUEST_LOGGER,
  type RequestLogger,
} from './common/logging-timeout.interceptor.js'
import { Readiness } from './common/readiness.js'
import { RedisModule } from './common/redis.module.js'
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
        RedisModule,
        ScheduleModule.forRoot(),
        RequestContextModule,
        AuthModule,
        UsersModule,
        TenantsModule,
        TicketsModule,
      ],
      controllers: [AppController],
      providers: [
        Readiness,
        { provide: REQUEST_LOGGER, useValue: options.logger ?? null },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: TenantGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_INTERCEPTOR, useClass: LoggingTimeoutInterceptor },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }
  }
}
