import { it, expect } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createTicketServer } from '../starter/tickets.ts'
it('先按状态过滤，再按稳定顺序取页', async () =>
  withServer(createTicketServer(), async (base) => {
    const res = await fetch(base + '/api/v1/tickets?state=open&page=2&pageSize=1')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      items: [{ id: '3', title: '网络排查', state: 'open' }],
      pagination: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
    })
  }))
it('空页、默认值与越界参数', async () =>
  withServer(createTicketServer(), async (base) => {
    const root = base + '/api/v1/tickets'
    expect(await (await fetch(root + '?page=2')).json()).toEqual({
      items: [],
      pagination: { page: 2, pageSize: 20, total: 3, totalPages: 1 },
    })
    for (const query of ['page=-1', 'pageSize=101', 'page=1&page=2', 'page=1e2', 'state=broken']) {
      const res = await fetch(root + '?' + query)
      expect(res.status, query).toBe(400)
      expect(await res.json()).toMatchObject({ status: 400 })
    }
  }))
