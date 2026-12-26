import { randomUUID } from 'node:crypto'

import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { FastifyRequest } from 'fastify'

import { RedisService } from '../common/redis.module.js'
import { AppConfigService } from '../config/config.service.js'

@Injectable()
export class LoginLimitGuard implements CanActivate {
  private readonly prefix: string

  constructor(
    private readonly redis: RedisService,
    config: AppConfigService,
  ) {
    this.prefix =
      config.get('NODE_ENV') === 'test' ? 'test:login:' + randomUUID() + ':' : 'workhub:login:'
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { ip } = context.switchToHttp().getRequest<FastifyRequest>()
    const key = this.prefix + ip
    const result = await this.redis.client
      .multi()
      .incr(key)
      .expire(key, 60, 'NX')
      .exec()
      .catch(() => null)
    const hits = result?.[0]?.[1]
    if (typeof hits !== 'number' || result?.[1]?.[0] !== null) {
      throw new ServiceUnavailableException()
    }
    if (hits > 5) throw new HttpException('尝试次数太多，请一分钟后再试', 429)
    return true
  }
}
