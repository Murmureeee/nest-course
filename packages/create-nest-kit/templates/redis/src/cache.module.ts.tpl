import { Controller, Get, Injectable, Module, type OnModuleDestroy } from '@nestjs/common'
import { Redis } from 'ioredis'
import { z } from 'zod'

export function connection() {
  return {
    host: z.string().min(1).parse(process.env['REDIS_HOST']),
    port: z.coerce.number().int().positive().max(65535).parse(process.env['REDIS_PORT']),
  }
}

@Injectable()
class Cache implements OnModuleDestroy {
  readonly client = new Redis({ ...connection(), maxRetriesPerRequest: 1 })

  constructor() {
    this.client.on('error', () => console.warn('Redis 连接暂不可用'))
  }

  onModuleDestroy() {
    this.client.disconnect()
  }
}

@Controller('cache')
class CacheController {
  constructor(private readonly cache: Cache) {}

  @Get('ping')
  async ping() {
    return { reply: await this.cache.client.ping() }
  }
}

@Module({ controllers: [CacheController], providers: [Cache] })
export class CacheModule {}
