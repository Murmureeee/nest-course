import assert from 'node:assert/strict'
import { on } from 'node:events'

import { Worker } from 'bullmq'

import { RedisModule } from '../../../workhub-05/dist/common/redis.module.js'
import { TicketsModule } from '../../../workhub-05/dist/tickets/tickets.module.js'
import { openLab } from '../lab.js'
import { Dispatch, NoticeModule, type Notice } from './channels.js'
import { Local, Print } from './handlers.js'

const lab = await openLab([], [], {
  imports: [RedisModule, TicketsModule, NoticeModule.register([Print, Local], ['print', 'local'])],
})
const dispatch = lab.app.get(Dispatch)
const worker = new Worker<Notice>(
  'workhub-claims',
  async (job) => {
    await dispatch.send(job.data)
    return job.data.ticketId
  },
  { connection: { host: '127.0.0.1', port: 56307 } },
)
try {
  await worker.waitUntilReady()
  const lin = await lab.actor('lin', await lab.tenant('acme'))
  const ticket = await lab.ticket(lin, '通知渠道练习')
  const finished = on(worker, 'completed', { signal: AbortSignal.timeout(8000) })
  const claim = () => lin.post('/api/tickets/' + ticket.id + '/claim')
  assert.equal((await claim()).status, 200)
  for await (const [, ticketId] of finished) {
    if (ticketId === ticket.id) break
  }
  assert.equal((await claim()).status, 409)
  const inbox = lab.app.get(Local).received.filter((n) => n.ticketId === ticket.id)
  assert.deepEqual(inbox, [{ ticketId: ticket.id, tenantId: lin.tenantId, userId: lin.userId }])
  console.log('领取 200，重复 409，local 收到', inbox.length, '条')
} finally {
  await worker.close()
  await lab.app.close()
}
