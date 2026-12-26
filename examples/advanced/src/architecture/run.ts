import assert from 'node:assert/strict'

import { z } from 'zod'

import { openLab } from '../lab.js'
import { LocalNotices, ReviewController } from './controller.js'
import { PrismaStore } from './store.js'

const lab = await openLab([ReviewController], [PrismaStore, LocalNotices])
try {
  const tenantId = await lab.tenant('desk')
  const lin = await lab.actor('lin', tenantId)
  const bo = await lab.actor('bo', tenantId)
  const ticket = await lab.ticket(lin, '换一台打印机')
  const path = '/api/tickets/' + ticket.id
  const early = await bo.post(path + '/claim')
  const claimFromScript = () =>
    fetch(lab.url + path + '/claim', {
      method: 'POST',
      headers: lin.headers,
    })
  assert.equal((await claimFromScript()).status, 409)
  const denied = await bo.post(path + '/approve')
  const accepted = await lin.post(path + '/approve')
  const repeat = await lin.post(path + '/approve')
  const steps = [early.status, denied.status, accepted.status, repeat.status]
  console.log('抢先领取、越权审批、正常审批、重复审批', steps)
  assert.deepEqual(steps, [409, 403, 200, 409])

  const results = await Promise.all([claimFromScript(), bo.post(path + '/claim')])
  const statuses = results.map((r) => r.status).sort((a, b) => a - b)
  const winner = results.find((r) => r.ok)
  assert.deepEqual(statuses, [200, 409])
  assert.ok(winner)
  const { actorId } = z.object({ actorId: z.uuid() }).parse(await winner.json())
  const saved = await lab.db.withTenant(tenantId, (tx) =>
    tx.ticket.findUniqueOrThrow({ where: { id: ticket.id } }),
  )
  const messages = lab.app.get(LocalNotices).messages
  assert.equal(saved.assigneeId, actorId)
  assert.equal(saved.status, 'in_progress')
  assert.equal(messages.length, 1)
  assert.equal(messages[0]?.actorId, actorId)
  console.log(
    '同时领取',
    statuses,
    '数据库领取人',
    actorId === lin.userId ? 'Lin' : 'Bo',
    '通知',
    messages.length,
  )
} finally {
  await lab.app.close()
}
