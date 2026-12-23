import { it, expect } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createTicketServer } from '../starter/tickets.ts'
const headers = { 'content-type': 'application/json' }
it('创建时忽略越权字段。按 Location 读回同一条，再提交返回冲突', async () =>
  withServer(createTicketServer(), async (base) => {
    const url = base + '/api/v1/tickets'
    const post = () =>
      fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: ' 打印机卡纸 ', id: '1', state: 'closed' }),
      })
    const res = await post()
    expect(res.status).toBe(201)
    expect(res.headers.get('location')).toBe('/api/v1/tickets/4')
    const expected = { id: '4', title: '打印机卡纸', state: 'open' }
    expect(await res.json()).toEqual(expected)
    expect(await (await fetch(url + '/4')).json()).toEqual(expected)
    const duplicate = await post()
    expect(duplicate.status).toBe(409)
    expect(await duplicate.json()).toMatchObject({ code: 'TICKET_TITLE_EXISTS' })
  }))
it('坏请求不改变存储，区分语法和字段校验', async () =>
  withServer(createTicketServer(), async (base) => {
    const url = base + '/api/v1/tickets'
    for (const [body, expected] of [
      ['{', 400],
      ['null', 422],
      ['{"title":"   "}', 422],
      [JSON.stringify({ title: 'a'.repeat(81) }), 422],
    ] as const) {
      const res = await fetch(url, { method: 'POST', headers, body })
      expect(res.status).toBe(expected)
      if (expected === 422)
        expect(await res.json()).toMatchObject({
          code: 'VALIDATION_FAILED',
          errors: [{ field: 'title' }],
        })
    }
    expect(await (await fetch(url)).json()).toMatchObject({ pagination: { total: 3 } })
  }))
