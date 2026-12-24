import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'

import {
  createParamDecorator,
  UnsupportedMediaTypeException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common'
import type { FastifyRequest } from 'fastify'

export interface Entry {
  id: string
  step: string
  ms?: number
}
interface Visit {
  id: string
  write: (entry: Entry) => void
  actor?: string
}
const visits = new AsyncLocalStorage<Visit>()
export function mark(step: string, ms?: number) {
  const visit = visits.getStore()
  if (visit) visit.write(ms === undefined ? { id: visit.id, step } : { id: visit.id, step, ms })
}
// #region middleware
export function track(write: Visit['write']) {
  return (_req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const id = randomUUID()
    res.setHeader('X-Request-Id', id)
    visits.run({ id, write }, () => {
      mark('middleware')
      next()
    })
  }
}
// #endregion middleware
// #region guard
export class Editor {
  canActivate(context: ExecutionContext) {
    mark('guard')
    const req = context.switchToHttp().getRequest<FastifyRequest>()
    const role = req.headers['x-demo-role']
    if (role === 'reader') return false
    if (role !== 'editor') throw new UnauthorizedException()
    if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json')
      throw new UnsupportedMediaTypeException()
    const visit = visits.getStore()
    if (!visit) throw new Error('缺少请求上下文')
    visit.actor = 'editor-7'
    return true
  }
}
// #endregion guard
// #region actor
export const Actor = createParamDecorator(() => {
  const actor = visits.getStore()?.actor
  if (!actor) throw new UnauthorizedException()
  return actor
})
// #endregion actor
