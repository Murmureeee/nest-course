import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'

import { connectAsync } from 'mqtt'

import { openLab } from '../lab.js'
import { decodeAlert } from './alert.js'

const broker = 'mqtt://127.0.0.1:51883'
const topic = 'workhub/desk/printer-01/paper'

async function login(username: string, password: string) {
  return connectAsync(broker, { username, password, reconnectPeriod: 0, connectTimeout: 5000 })
}

const lab = await openLab([], [])
try {
  const desk = await lab.tenant('desk')
  const lin = await lab.actor('lin', desk)
  const service = await login('workhub', 'local_inbox')
  try {
    await service.subscribeAsync(topic, { qos: 1 })
    const printer = await login('printer', 'local_printer')
    try {
      const eventId = randomUUID()
      const seen = new Set<string>()
      const bad = process.argv.includes('--bad')
      const body = bad ? { eventId, state: 'empty', tenantId: 'acme' } : { eventId, state: 'empty' }
      for (let n = 0; n < (process.argv.includes('--repeat') ? 2 : 1); n++) {
        const [packet]: [unknown[], unknown] = await Promise.all([
          once(service, 'message', { signal: AbortSignal.timeout(5000) }),
          printer.publishAsync(topic, JSON.stringify(body), { qos: 1 }),
        ])
        const [name, payload] = packet
        assert.equal(name, topic)
        assert.ok(Buffer.isBuffer(payload))
        console.log('收到主题', name)
        const alert = decodeAlert(payload)
        if (!alert) {
          console.log('忽略格式不符的设备消息')
          continue
        }
        if (seen.has(alert.eventId)) {
          console.log('忽略重复上报')
          continue
        }
        await lab.ticket(lin, '打印机缺纸 ' + alert.eventId)
        seen.add(alert.eventId)
      }
      const count = await lab.db.withTenant(desk, (tx) =>
        tx.ticket.count({ where: { tenantId: desk, title: '打印机缺纸 ' + eventId } }),
      )
      assert.equal(count, bad ? 0 : 1)
      console.log('Desk 新增工单', count, '张')
    } finally {
      await printer.endAsync(true)
    }
  } finally {
    await service.endAsync(true)
  }
} finally {
  await lab.app.close()
}
