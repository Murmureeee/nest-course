import { setTimeout as delay } from 'node:timers/promises'

import { Injectable, ServiceUnavailableException } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import { RedisService } from './redis.module.js'

@Injectable()
export class Readiness {
  draining = false

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async check() {
    if (this.draining) throw new ServiceUnavailableException()
    const ok = await Promise.race([
      Promise.all([this.prisma.$queryRaw`SELECT 1`, this.redis.client.ping()])
        .then(() => true)
        .catch(() => false),
      delay(1000, false, { ref: false }),
    ])
    if (!ok || this.draining) throw new ServiceUnavailableException()
    return { status: 'ready' }
  }
}
