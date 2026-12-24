import { expect, it } from 'vitest'

import { body, created, live, problem, users } from './http.ts'

it('A41 域名精确匹配，忽略大小写，过滤后分页', () =>
  live(async (request) => {
    expect((await request(users, body)).status).toBe(201)
    const res = await request(users + '?domain=EXAMPLE.ORG&pageSize=1&page=3')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      items: [created],
      pagination: { page: 3, pageSize: 1, total: 3, totalPages: 3 },
    })
    const extra = await request(users, '{"name":"Bo","email":"bo@new.org"}')
    expect(extra.status).toBe(201)
    expect((await request(users + '?domain=new.org')).body).toEqual({
      items: [{ id: '4', name: 'Bo', email: 'bo@new.org' }],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    })
  }))
it('A42 子串不算域名，空白、重复或带 @ 的过滤条件返回问题详情', () =>
  live(async (request) => {
    expect((await request(users + '?domain=ample.org')).body).toEqual({
      items: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    })
    for (const query of ['domain=', 'domain=%20', 'domain=x.org&domain=x.org', 'domain=a@b.org'])
      problem(await request(users + '?' + query), 400, 'INVALID_DOMAIN')
  }))
