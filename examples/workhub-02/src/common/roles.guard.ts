import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { FastifyRequest } from 'fastify'

import { ROLES_KEY, type Role } from './roles.decorator.js'

const VALID_ROLES = new Set<string>(['member', 'agent', 'admin'])

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    // 没有标记 @Roles() 的接口默认公开放行
    if (!requiredRoles || requiredRoles.length === 0) {
      return true
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>()
    const rawRole = request.headers['x-role']
    const role = typeof rawRole === 'string' ? rawRole.trim().toLowerCase() : ''

    // 本阶段用 X-Role 模拟身份头，阶段 04 会替换为真实 JWT 认证
    if (!role || !VALID_ROLES.has(role)) {
      throw new UnauthorizedException('缺少有效的 X-Role 身份头（支持 member / agent / admin）')
    }

    if (!requiredRoles.includes(role as Role)) {
      throw new ForbiddenException(
        `当前角色 ${role} 无权执行此操作，需要：${requiredRoles.join(' / ')}`,
      )
    }

    return true
  }
}
