import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { z } from 'zod'

import { openLab } from '../lab.js'
import { ClaimController } from './claim.js'

async function start(file: string, ...args: string[]) {
  const path = fileURLToPath(new URL(file, import.meta.url))
  const { stdout } = await promisify(execFile)(process.execPath, [path, ...args], {
    timeout: 20000,
  })
  process.stdout.write(stdout)
}

const lab = await openLab([ClaimController], [])
try {
  const tenantId = await lab.tenant('acme')
  const read = (eventId: string) =>
    lab.db.withTenant(tenantId, async (tx) => {
      const [row] = await tx.$queryRaw<{ status: string; sent: boolean; notices: number }[]>`
      SELECT t.status::text, o.sent_at IS NOT NULL AS sent,
        (SELECT count(*)::int FROM notifications n WHERE n.event_id = o.event_id) AS notices
      FROM outbox o JOIN tickets t ON o.ticket_id = t.id
      WHERE o.event_id = ${eventId}::uuid`
      console.log(row)
      return row
    })
  const resume = process.argv.includes('--resume')
  let eventId: string
  if (resume) {
    const [pending] = await lab.db.withTenant(
      tenantId,
      (tx) => tx.$queryRaw<{ event_id: string }[]>`
      SELECT event_id FROM outbox WHERE sent_at IS NULL ORDER BY event_id LIMIT 1`,
    )
    if (!pending) throw new Error('没有待发事件，先用 --pause 领取')
    eventId = pending.event_id
  } else {
    const lin = await lab.actor('lin', tenantId)
    const ticket = await lab.ticket(lin, '补发领取通知')
    const path = '/api/tickets/' + ticket.id + '/claim'
    const result = await lin.post(path)
    assert.equal(result.status, 200)
    eventId = z.object({ eventId: z.uuid() }).parse(await result.json()).eventId
    assert.equal((await lin.post(path)).status, 409)
    console.log('发布进程尚未启动', eventId)
    assert.deepEqual(await read(eventId), { status: 'in_progress', sent: false, notices: 0 })
  }
  if (!process.argv.includes('--pause')) {
    if (!resume) {
      await start('./publish.js', '--stop-after-confirm')
      await start('./consume.js', ...(process.argv.includes('--retry') ? ['--retry'] : []))
      assert.deepEqual(await read(eventId), { status: 'in_progress', sent: false, notices: 1 })
    }
    await start('./publish.js')
    await start('./consume.js')
    assert.deepEqual(await read(eventId), { status: 'in_progress', sent: true, notices: 1 })
  }
} finally {
  await lab.app.close()
}
