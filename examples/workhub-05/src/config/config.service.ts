// src/config/config.service.ts
import { Inject, Injectable } from '@nestjs/common'

import type { AppConfig } from './config.schema.js'

export const APP_CONFIG = Symbol('APP_CONFIG')

@Injectable()
export class AppConfigService {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config[key]
  }
}
