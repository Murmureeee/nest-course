// src/config/config.module.ts
import { type DynamicModule, Global, Module } from '@nestjs/common'

import { parseAppConfig } from './config.schema.js'
import { APP_CONFIG, AppConfigService } from './config.service.js'

@Global()
@Module({})
export class AppConfigModule {
  static forRoot(env: Record<string, string | undefined> = process.env): DynamicModule {
    return {
      module: AppConfigModule,
      providers: [
        {
          provide: APP_CONFIG,
          useFactory: () => parseAppConfig(env),
        },
        AppConfigService,
      ],
      exports: [AppConfigService],
    }
  }
}
