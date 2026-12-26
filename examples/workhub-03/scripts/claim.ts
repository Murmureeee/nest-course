import assert from 'node:assert/strict'

import { z } from 'zod'

const api = 'http://127.0.0.1:' + (process.env['PORT'] ?? '3000') + '/api'
const company = z.object({ id: z.uuid(), slug: z.string() })
const user = z.object({ id: z.uuid(), email: z.email() })
const tenants = z.array(company).parse(await (await fetch(api + '/tenants')).json())
const users = z.array(user).parse(await (await fetch(api + '/users')).json())
const acme = tenants.find((t) => t.slug === 'acme')
const lin = users.find((u) => u.email === 'lin@workhub.local')
const mei = users.find((u) => u.email === 'mei@workhub.local')
assert(acme && lin && mei, '请检查 03 种子数据和服务端口')

const members = z
  .array(z.object({ user }))
  .parse(await (await fetch(api + '/tenants/' + acme.id + '/members')).json())
for (const person of [lin, mei]) {
  assert(
    members.some((m) => m.user.id === person.id),
    person.email + ' 需要先加入 Acme',
  )
}

const url = api + '/tenants/' + acme.id + '/tickets'
function post(path: string, data: object) {
  return fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
}

const created = await post(url, { title: '两人领取实验', createdById: lin.id })
assert.equal(created.status, 201)
const ticket = z.object({ id: z.uuid(), status: z.string() }).parse(await created.json())
assert.equal(ticket.status, 'open')
const detail = url + '/' + ticket.id

const race = async () => {
  const results = await Promise.all([
    post(detail + '/claim', { assigneeId: lin.id }),
    post(detail + '/claim', { assigneeId: mei.id }),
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
  .object({
    assignee: z.object({ id: z.uuid(), name: z.string() }),
  })
  .parse(await (await fetch(detail)).json())
assert.equal(saved.assignee.id, winner.id)
console.log('处理人', saved.assignee.name)

const removed = await fetch(detail, { method: 'DELETE' })
assert.equal(removed.status, 204)
