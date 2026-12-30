// src/config/config.module.ts
import { type DynamicModule, Global, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { parseAppConfig } from './config.schema.js'
import { AppConfigService } from './config.service.js'

@Global()
@Module({})
export class AppConfigModule {
  static forRoot(env: Record<string, string | undefined> = process.env): DynamicModule {
    return {
      module: AppConfigModule,
      imports: [
        ConfigModule.forRoot({
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => parseAppConfig(env)],
        }),
      ],
      providers: [AppConfigService],
      exports: [AppConfigService],
    }
  }
}
