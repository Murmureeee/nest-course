import { createParamDecorator, SetMetadata } from '@nestjs/common'

import { type AuthUser, type MemberRole, type TenantScope } from '../common/tenant-context.js'

export const IS_PUBLIC_KEY = 'isPublic'
export const SKIP_TENANT_KEY = 'skipTenant'
export const ROLES_KEY = 'roles'

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true)
export const SkipTenant = () => SetMetadata(SKIP_TENANT_KEY, true)
export const Roles = (...roles: MemberRole[]) => SetMetadata(ROLES_KEY, roles)

export const CurrentUser = createParamDecorator((_data: unknown, ctx): AuthUser => {
  const req = ctx.switchToHttp().getRequest<{ authUser?: AuthUser }>()
  if (!req.authUser) throw new Error('CurrentUser 只能在已认证路由中使用')
  return req.authUser
})

export const CurrentTenant = createParamDecorator((_data: unknown, ctx): TenantScope => {
  const req = ctx.switchToHttp().getRequest<{ tenantScope?: TenantScope }>()
  if (!req.tenantScope) throw new Error('CurrentTenant 只能在租户路由中使用')
  return req.tenantScope
})
