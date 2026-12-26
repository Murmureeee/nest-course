import assert from 'node:assert/strict'

import { z } from 'zod'

const api = 'http://127.0.0.1:' + (process.env['PORT'] ?? '3000') + '/api'
const company = z.object({ id: z.uuid(), slug: z.string() })
const tenants = z.array(company).parse(await (await fetch(api + '/tenants')).json())
const acme = tenants.find((t) => t.slug === 'acme')
assert(acme, '请检查 Acme 种子数据')

const user = z.object({ id: z.uuid(), email: z.email() })
const members = z
  .array(z.object({ user }))
  .parse(await (await fetch(api + '/tenants/' + acme.id + '/members')).json())
const lin = members.find((m) => m.user.email === 'lin@workhub.local')?.user
const mei = members.find((m) => m.user.email === 'mei@workhub.local')?.user
assert(lin && mei, '请检查 Lin 与 Mei 在 Acme 的成员关系')

const url = api + '/tenants/' + acme.id + '/tickets'
function post(path: string, data: object, actorId: string) {
  return fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-role': 'agent', 'x-actor-id': actorId },
    body: JSON.stringify(data),
  })
}

const created = await post(url, { title: '两人领取实验' }, lin.id)
assert.equal(created.status, 201)
const ticket = z.object({ id: z.uuid(), status: z.string() }).parse(await created.json())
assert.equal(ticket.status, 'open')
const detail = url + '/' + ticket.id

const race = async () => {
  const results = await Promise.all([
    post(detail + '/claim', { assigneeId: lin.id }, lin.id),
    post(detail + '/claim', { assigneeId: mei.id }, mei.id),
  ])
  const codes = results.map((r) => r.status)
  console.log('Lin、Mei 的响应', codes)
  return codes
}

const first = await race()
assert.deepEqual(
  [...first].sort((a, b) => a - b),
  [200, 409],
)
const winner = first[0] === 200 ? lin : mei
assert.deepEqual(await race(), [409, 409])
const saved = z
  .object({ assignee: z.object({ id: z.uuid(), name: z.string() }) })
  .parse(await (await fetch(detail)).json())
assert.equal(saved.assignee.id, winner.id)
console.log('处理人', saved.assignee.name)

const removed = await fetch(detail, { method: 'DELETE', headers: { 'x-role': 'admin' } })
assert.equal(removed.status, 204)
