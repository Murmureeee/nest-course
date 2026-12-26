import { AsyncLocalStorage } from 'node:async_hooks'
import type { IncomingMessage, ServerResponse } from 'node:http'

import { Injectable, UnauthorizedException } from '@nestjs/common'

export type MemberRole = 'owner' | 'admin' | 'agent' | 'member'

export interface AuthUser {
  userId: string
  email: string
}

export interface TenantScope {
  tenantId: string
  role: MemberRole
}

export interface RequestStore {
  user?: AuthUser
  tenant?: TenantScope
}

const storage = new AsyncLocalStorage<RequestStore>()

// 每个 HTTP 请求在中间件层开启一个独立的 AsyncLocalStorage 容器，避免多请求串上下文
export function tenantContextMiddleware(
  _req: IncomingMessage,
  _res: ServerResponse,
  next: () => void,
): void {
  storage.run({}, next)
}

@Injectable()
export class TenantContextService {
  setUser(user: AuthUser): void {
    const store = storage.getStore()
    if (store) store.user = user
  }

  getUser(): AuthUser | undefined {
    return storage.getStore()?.user
  }

  requireUser(): AuthUser {
    const user = this.getUser()
    if (!user) throw new UnauthorizedException('缺少已认证的用户上下文')
    return user
  }

  setTenant(tenant: TenantScope): void {
    const store = storage.getStore()
    if (store) store.tenant = tenant
  }

  getTenant(): TenantScope | undefined {
    return storage.getStore()?.tenant
  }

  requireTenant(): TenantScope {
    const tenant = this.getTenant()
    if (!tenant) throw new UnauthorizedException('缺少已验证的租户上下文')
    return tenant
  }
}
