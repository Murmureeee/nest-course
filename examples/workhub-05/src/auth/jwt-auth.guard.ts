import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { FastifyRequest } from 'fastify'

import { type AuthUser, TenantContextService } from '../common/tenant-context.js'
import { IS_PUBLIC_KEY } from './auth.decorators.js'
import { TokenService } from './token.service.js'

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true

    const request = context.switchToHttp().getRequest<FastifyRequest & { authUser?: AuthUser }>()
    const authHeader = request.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('缺少有效的 Bearer 访问令牌')
    }

    const token = authHeader.slice('Bearer '.length).trim()
    const user = await this.tokens.verifyAccessToken(token)
    request.authUser = user
    this.tenantContext.setUser(user)
    return true
  }
}
