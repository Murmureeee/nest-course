import { Injectable } from '@nestjs/common'

import { log } from '../common/log.js'
import { RedisService } from '../common/redis.module.js'
import { PrismaService } from '../prisma/prisma.service.js'

export function countKey(tenantId: string) {
  return 'workhub:open:' + tenantId
}

@Injectable()
export class OpenCountService {
  constructor(
    private readonly redis: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  async read(tenantId: string) {
    const key = countKey(tenantId)
    const cached = await this.redis.client.get(key).catch(() => null)
    if (cached !== null) return { count: Number(cached), source: 'redis' }

    const count = await this.prisma.withTenant(tenantId, (tx) =>
      tx.ticket.count({ where: { tenantId, status: 'open', deletedAt: null } }),
    )
    await this.redis.client
      .set(key, String(count), 'EX', 30)
      .catch(() => log.warn({ event: 'count.store_failed', tenantId }))
    return { count, source: 'postgres' }
  }

  async invalidate(tenantId: string) {
    await this.redis.client
      .del(countKey(tenantId))
      .catch(() => log.warn({ event: 'count.invalidate_failed', tenantId }))
  }
}
