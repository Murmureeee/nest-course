import { it, expect } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createTicketServer } from '../starter/tickets.ts'
it('按 id 读取单条，没有额外成功包装', async () =>
  withServer(createTicketServer(), async (base) => {
    const res = await fetch(base + '/api/v1/tickets/1')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    expect(await res.json()).toEqual({ id: '1', title: '工位报修', state: 'open' })
  }))
it('不存在的工单保留问题代码和请求 ID', async () =>
  withServer(createTicketServer(), async (base) => {
    const res = await fetch(base + '/api/v1/tickets/99')
    expect(res.status).toBe(404)
    expect(res.headers.get('content-type')).toContain('application/problem+json')
    expect(res.headers.get('x-request-id')).toBeTruthy()
    const error: unknown = await res.json()
    expect(error).toMatchObject({
      code: 'TICKET_NOT_FOUND',
      status: 404,
      requestId: res.headers.get('x-request-id'),
    })
    expect(error).toHaveProperty('type', expect.any(String))
    expect(error).toHaveProperty('title', expect.any(String))
  }))
