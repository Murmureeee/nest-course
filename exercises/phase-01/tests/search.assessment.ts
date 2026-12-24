import { it, expect } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createTicketServer } from '../starter/tickets.ts'

it('标题子串命中两项，按匹配总数分页', async () =>
  withServer(createTicketServer(), async (base) => {
    const response = await fetch(base + '/api/v1/tickets?search=修&page=2&pageSize=1')
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      items: [{ id: '2', title: '门禁维修', state: 'closed' }],
      pagination: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
    })
  }))
it('标题与状态同时匹配，交集为空返回空页', async () =>
  withServer(createTicketServer(), async (base) => {
    for (const [query, total] of [
      ['search=网络&state=open', 1],
      ['search=网络&state=closed', 0],
      ['search=不存在', 0],
    ] as const) {
      const response = await fetch(base + '/api/v1/tickets?' + query)
      expect(response.status, query).toBe(200)
      expect(await response.json(), query).toMatchObject({
        items: total ? [{ id: '3' }] : [],
        pagination: { total },
      })
    }
  }))
it('空串和纯空白搜索返回 400', async () =>
  withServer(createTicketServer(), async (base) => {
    for (const query of ['search=', 'search=%20%20']) {
      const response = await fetch(base + '/api/v1/tickets?' + query)
      expect(response.status, query).toBe(400)
      expect(await response.json()).toMatchObject({ status: 400 })
    }
  }))
