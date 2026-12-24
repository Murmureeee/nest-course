import { Ajv2020 } from 'ajv/dist/2020.js'
import { expect, it } from 'vitest'
import { z } from 'zod'

import { users, lin, body, created, live, object } from './http.ts'

it('P410 真实公开值、响应头和 OpenAPI 3.1 内联结构一致', () =>
  live(async (request) => {
    const doc = await request('/openapi.json')
    expect(doc.status).toBe(200)
    expect(doc.body['openapi']).toMatch(/^3\.1\./)
    const response = z.object({
      headers: object,
      content: z.record(z.string(), z.object({ schema: object })),
    })
    const routes = z
      .record(
        z.string(),
        z.record(z.string(), z.object({ responses: z.record(z.string(), response) })),
      )
      .parse(doc.body['paths'])
    const validate = new Ajv2020({ strict: false })
    for (const [suffix, payload, status] of [
      ['/1', undefined, 200],
      ['', undefined, 200],
      ['', body, 201],
      ['', '{}', 422],
      ['/99', undefined, 404],
      ['', body, 409],
    ] as const) {
      const res = await request(users + suffix, payload)
      expect(res.status).toBe(status)
      expect(res.id).toBeTruthy()
      const spec =
        routes[users + (suffix ? '/{id}' : '')]?.[payload ? 'post' : 'get']?.responses[status]
      expect(spec).toBeDefined()
      const media = status < 400 ? 'application/json' : 'application/problem+json'
      expect(res.headers.get('content-type')?.split(';')[0]).toBe(media)
      const schema = spec!.content[media]?.schema
      expect(schema).toBeDefined()
      const names = Object.keys(spec!.headers).map((k) => k.toLowerCase())
      expect(names).toContain('x-request-id')
      if (status === 201) expect(names).toContain('location')
      expect(validate.validate(schema!, res.body), validate.errorsText()).toBe(true)
      if (status < 400) {
        if (status === 201) expect(res.body).toEqual(created)
        else if (suffix) expect(res.body).toEqual(lin)
        else {
          expect(res.body).toEqual({
            items: [lin, { id: '2', name: 'Mei', email: 'mei@example.org' }],
            pagination: { page: 1, pageSize: 20, total: 2, totalPages: 1 },
          })
          expect(
            validate.validate(schema!, {
              ...res.body,
              items: [{ ...lin, password: 'private-input' }],
            }),
          ).toBe(false)
        }
        expect(validate.validate(schema!, { ...res.body, password: 'private-input' })).toBe(false)
      } else expect(validate.validate(schema!, {})).toBe(false)
    }
  }))
