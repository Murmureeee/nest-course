import { Global, Injectable, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import { Redis } from 'ioredis'

import { AppConfigService } from '../config/config.service.js'
import { log } from './log.js'

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  readonly client: Redis

  constructor(config: AppConfigService) {
    this.client = new Redis({
      host: config.get('REDIS_HOST'),
      port: config.get('REDIS_PORT'),
      lazyConnect: true,
      connectTimeout: 1000,
      commandTimeout: 700,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
    })
    this.client.on('error', () => log.warn({ event: 'redis.unavailable' }))
  }

  async onModuleInit() {
    await this.client.connect().catch(() => log.warn({ event: 'redis.initial_connect_failed' }))
  }

  onModuleDestroy() {
    this.client.disconnect()
  }
}

@Global()
@Module({ providers: [RedisService], exports: [RedisService] })
export class RedisModule {}
