import { type DynamicModule, Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'

import { AppController } from './app.controller.js'
import { AuthModule } from './auth/auth.module.js'
import { JwtAuthGuard } from './auth/jwt-auth.guard.js'
import { RolesGuard } from './auth/roles.guard.js'
import { TenantGuard } from './auth/tenant.guard.js'
import { HttpExceptionFilter } from './common/http-exception.filter.js'
import { Readiness } from './common/readiness.js'
import { RedisModule } from './common/redis.module.js'
import { AppConfigModule } from './config/config.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { TicketsModule } from './tickets/tickets.module.js'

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
        RedisModule,
        ScheduleModule.forRoot(),
        AuthModule,
        TicketsModule,
      ],
      controllers: [AppController],
      // 全局守卫按注册顺序执行：1. 验 JWT -> 2. 验 X-Tenant-Id 成员身份 -> 3. 验 @Roles()
      providers: [
        Readiness,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: TenantGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ],
    }
  }
}
