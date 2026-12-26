import { Global, Injectable, Module, type OnModuleDestroy } from '@nestjs/common'
import { Redis } from 'ioredis'

import { AppConfigService } from '../config/config.service.js'
import { log } from './log.js'

@Injectable()
export class RedisService implements OnModuleDestroy {
  readonly client: Redis

  constructor(config: AppConfigService) {
    this.client = new Redis({
      host: config.get('REDIS_HOST'),
      port: config.get('REDIS_PORT'),
      connectTimeout: 1000,
      commandTimeout: 700,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
    })
    this.client.on('error', () => log.warn({ event: 'redis.unavailable' }))
  }

  onModuleDestroy() {
    this.client.disconnect()
  }
}

@Global()
@Module({ providers: [RedisService], exports: [RedisService] })
export class RedisModule {}
