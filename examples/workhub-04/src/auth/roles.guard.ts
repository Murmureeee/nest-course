import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { type MemberRole, TenantContextService } from '../common/tenant-context.js'
import { ROLES_KEY } from './auth.decorators.js'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantContext: TenantContextService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<MemberRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!required || required.length === 0) return true

    const tenant = this.tenantContext.requireTenant()
    if (!required.includes(tenant.role)) {
      throw new ForbiddenException(
        `你在当前租户的角色为 ${tenant.role}，需要以下角色之一：${required.join(' / ')}`,
      )
    }
    return true
  }
}
