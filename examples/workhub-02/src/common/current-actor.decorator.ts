import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { FastifyRequest } from 'fastify'

export interface RequestActor {
  id: string
  role: string
}

export const CurrentActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestActor => {
    const request = context.switchToHttp().getRequest<FastifyRequest>()
    const rawId = request.headers['x-actor-id']
    const rawRole = request.headers['x-role']
    return {
      id: typeof rawId === 'string' && rawId.trim() ? rawId.trim() : 'anonymous',
      role: typeof rawRole === 'string' && rawRole.trim() ? rawRole.trim().toLowerCase() : 'guest',
    }
  },
)
