import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { FastifyRequest } from 'fastify'
import { z } from 'zod'

import { type TenantScope, TenantContextService } from '../common/tenant-context.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { IS_PUBLIC_KEY, SKIP_TENANT_KEY } from './auth.decorators.js'

const UuidSchema = z.string().uuid()

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skip = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    const skipTenant = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (skip || skipTenant) return true

    const user = this.tenantContext.requireUser()
    const request = context
      .switchToHttp()
      .getRequest<FastifyRequest & { tenantScope?: TenantScope }>()
    const rawTenantId = request.headers['x-tenant-id']
    if (typeof rawTenantId !== 'string' || !UuidSchema.safeParse(rawTenantId).success) {
      throw new BadRequestException('请求头必须提供合法 UUID 格式的 X-Tenant-Id')
    }

    // 实时校验当前登录用户在目标租户下的成员身份与角色，防止伪造 X-Tenant-Id 跨公司访问
    const membership = await this.prisma.membership.findUnique({
      where: { tenantId_userId: { tenantId: rawTenantId, userId: user.userId } },
      select: { tenantId: true, role: true },
    })
    if (!membership) {
      throw new ForbiddenException('你不是目标租户的成员，无权访问该公司数据')
    }

    const scope: TenantScope = { tenantId: membership.tenantId, role: membership.role }
    request.tenantScope = scope
    this.tenantContext.setTenant(scope)
    return true
  }
}
