import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'

import { AppConfigService } from '../config/config.service.js'
import { PrismaClient } from '../generated/prisma/client.js'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: AppConfigService) {
    const adapter = new PrismaPg({
      connectionString: config.get('DATABASE_URL'),
    })
    super({ adapter })
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
