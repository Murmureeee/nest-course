import assert from 'node:assert/strict'

import { Ajv2020 } from 'ajv/dist/2020.js'
import { z } from 'zod'

const base = process.env.BASE_URL ?? 'http://127.0.0.1:3000'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
const doc = z
  .object({
    paths: z.record(
      z.string(),
      z.object({
        post: z.object({
          responses: z.record(
            z.string(),
            z.object({
              content: z.record(
                z.string(),
                z.object({ schema: z.record(z.string(), z.unknown()) }),
              ),
            }),
          ),
        }),
      }),
    ),
  })
  .parse(await (await fetch(base + '/openapi.json')).json())
const path = '/api/tickets/{id}/claim'
const responses = doc.paths[path].post.responses
const ajv = new Ajv2020()

/**
 * @param {string} url
 * @param {Record<string, string>} headers
 * @param {object} [data]
 */
async function post(url, headers, data) {
  const options = { method: 'POST', headers }
  if (data) {
    options.body = JSON.stringify(data)
    options.headers = { ...headers, 'content-type': 'application/json' }
  }
  return fetch(base + url, options)
}

const login = await post(
  '/api/auth/login',
  {},
  { email: 'lin@workhub.local', password: 'Workhub123!' },
)
assert.equal(login.status, 200, '请检查演示账号或登录频率')
const { accessToken, refreshToken } = z
  .object({ accessToken: z.string(), refreshToken: z.string() })
  .parse(await login.json())
const headers = { authorization: 'Bearer ' + accessToken }
try {
  const companies = z
    .array(z.object({ tenant: z.object({ slug: z.string(), id: z.string() }) }))
    .parse(await (await fetch(base + '/api/auth/me/tenants', { headers })).json())
  headers['x-tenant-id'] = companies.find((m) => m.tenant.slug === 'acme').tenant.id
  const ticket = z
    .object({ id: z.string() })
    .parse(await (await post('/api/tickets', headers, { title: '投影仪没有信号' })).json())
  for (const status of [200, 409]) {
    const response = await post(path.replace('{id}', ticket.id), headers)
    assert.equal(response.status, status)
    const type = response.headers.get('content-type').split(';')[0]
    const schema = responses[status].content[type].schema
    const body = z.record(z.string(), z.unknown()).parse(await response.json())
    if (status === 409 && process.argv.includes('--omit-id')) delete body.requestId
    assert.ok(ajv.validate(schema, body), ajv.errorsText())
    console.log(status, type, '通过')
  }
} finally {
  await post('/api/auth/logout', {}, { refreshToken })
}
