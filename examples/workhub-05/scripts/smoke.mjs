// 仅对专用的本机演示库执行，会创建少量工单。
import assert from 'node:assert/strict'

import { z } from 'zod'

const base = process.env.BASE_URL ?? 'http://127.0.0.1:3000'
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname))

/** @returns {Promise<unknown>} */
async function request(path, expected, headers = {}, method = 'GET', body) {
  const options = { method, headers }
  if (body) {
    options.headers = { ...headers, 'content-type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  const response = await fetch(base + path, options)
  assert.equal(response.status, expected, method + ' ' + path + ' 得到 ' + response.status)
  if (expected !== 204) return response.json()
}

const tickets = '/api/tickets'
const login = z
  .object({ user: z.object({ id: z.string() }), accessToken: z.string(), refreshToken: z.string() })
  .parse(
    await request('/api/auth/login', 200, {}, 'POST', {
      email: 'lin@workhub.local',
      password: 'Workhub123!',
    }),
  )
const user = { authorization: 'Bearer ' + login.accessToken }
try {
  const tenants = z
    .array(z.object({ tenant: z.object({ id: z.string(), slug: z.string() }) }))
    .parse(await request('/api/auth/me/tenants', 200, user))
  const scope = (slug) => ({
    ...user,
    'x-tenant-id': tenants.find((row) => row.tenant.slug === slug).tenant.id,
  })
  const acme = scope('acme')
  const nova = scope('nova')
  await request(tickets, 401)
  await request(tickets, 400, user)
  const rowSchema = z.object({ id: z.string() })
  /** @param {Record<string, string>} headers */
  const create = async (headers) =>
    rowSchema.parse(await request(tickets, 201, headers, 'POST', { title: '回归测试 · 投影仪' }))
  const ticket = await create(acme)
  const one = tickets + '/' + ticket.id
  await request(one, 404, nova)
  await request(one, 403, nova, 'DELETE')
  await request(one, 204, acme, 'DELETE')
  await request(one, 404, acme)
  await request(one, 404, acme, 'PATCH', { title: '不应修改' })
  await request(one + '/claim', 404, acme, 'POST')
  await request(one, 404, acme, 'DELETE')
  const page = z
    .object({
      items: z.array(rowSchema),
      pagination: z.object({ total: z.number() }),
    })
    .parse(await request(tickets, 200, acme))
  assert.ok(!page.items.some((row) => row.id === ticket.id))
  const stats = z.object({ total: z.number() }).parse(await request(tickets + '/stats', 200, acme))
  assert.equal(stats.total, page.pagination.total)
  await request(tickets + '/cursor?cursor=' + ticket.id, 400, acme)
  const events = z
    .array(z.object({ actorId: z.string(), action: z.string() }))
    .parse(await request(one + '/audit', 200, acme))
  assert.equal(events.length, 1)
  assert.equal(events[0].actorId, login.user.id)
  assert.equal(events[0].action, 'ticket.deleted')
  await request(one + '/audit', 403, nova)
  console.log('认证、跨租户隔离、软删除与审计通过')
  /** @param {Record<string, string>} headers */
  const read = async (headers) =>
    z
      .object({ count: z.number(), source: z.string() })
      .parse(await request(tickets + '/open-count', 200, headers))
  const before = await read(acme)
  const other = await read(nova)
  assert.equal((await read(acme)).source, 'redis')
  const fresh = await create(acme)
  assert.deepEqual(await read(acme), { count: before.count + 1, source: 'postgres' })
  assert.deepEqual(await read(nova), { count: other.count, source: 'redis' })
  const claim = tickets + '/' + fresh.id + '/claim'
  await request(claim, 200, acme, 'POST')
  const problem = z.object({ type: z.string() }).parse(await request(claim, 409, acme, 'POST'))
  assert.ok(problem.type.endsWith('ticket-not-open'))
  assert.deepEqual(await read(acme), { count: before.count, source: 'postgres' })
  assert.deepEqual(await read(nova), { count: other.count, source: 'redis' })
  const change = tickets + '/' + (await create(acme)).id
  await read(acme)
  await request(change, 200, acme, 'PATCH', { status: 'resolved' })
  assert.deepEqual(await read(acme), { count: before.count, source: 'postgres' })
  console.log('按租户计数、缓存命中、变更失效与重复领取通过', fresh.id)
} finally {
  await request('/api/auth/logout', 204, {}, 'POST', { refreshToken: login.refreshToken })
}
