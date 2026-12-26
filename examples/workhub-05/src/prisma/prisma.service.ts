import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'

import { AppConfigService } from '../config/config.service.js'
import { type Prisma, PrismaClient } from '../generated/prisma/client.js'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: AppConfigService) {
    const adapter = new PrismaPg({
      connectionString: config.get('DATABASE_URL'),
      connectionTimeoutMillis: 2000,
    })
    super({ adapter })
  }

  // 在同一事务内设置局部租户变量（is_local = true），驱动 PostgreSQL RLS，并在事务结束自动复位
  withTenant<T>(tenantId: string, fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`
      return fn(tx)
    })
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
