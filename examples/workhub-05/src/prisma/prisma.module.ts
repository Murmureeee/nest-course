import { Global, Module } from '@nestjs/common'

import { TenantContextService } from '../common/tenant-context.js'
import { PrismaService } from './prisma.service.js'

@Global()
@Module({
  providers: [PrismaService, TenantContextService],
  exports: [PrismaService, TenantContextService],
})
export class PrismaModule {}
