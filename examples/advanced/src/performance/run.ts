import assert from 'node:assert/strict'

import pg from 'pg'
import { z } from 'zod'

import { database, openLab } from '../lab.js'
import { k6 } from './driver.js'
import { List, POOL } from './list.js'
import { Traces } from './traces.js'

async function measure(max: number) {
  const pool = new pg.Pool({ connectionString: database, max, connectionTimeoutMillis: 3000 })
  const lab = await openLab([List], [Traces, { provide: POOL, useValue: pool }])
  try {
    const tenantId = await lab.tenant('bench')
    const lin = await lab.actor('lin', tenantId)
    const rows = await lab.db.withTenant(tenantId, (tx) => tx.ticket.count({ where: { tenantId } }))
    assert.equal(rows, 5000)
    const traces = lab.app.get(Traces)
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        const response = await fetch(lab.url + '/api/tickets', { headers: lin.headers })
        assert.equal(response.status, 200)
        assert.equal(
          z
            .array(z.object({ id: z.uuid(), tenantId: z.literal(tenantId) }))
            .parse(await response.json()).length,
          20,
        )
      }),
    )
    traces.exporter.reset()
    const result = await k6(
      new URL('./load.js', import.meta.url),
      lab.url,
      tenantId,
      lin.accessToken,
    )
    assert.equal(result.total, 160)
    assert.equal(result.failed, 0)
    assert.equal(result.passed, 1)
    console.log(
      '请求数',
      result.total,
      '连接上限',
      max,
      'P95',
      result.p95.toFixed(2),
      'ms',
      result.perSecond.toFixed(2),
      '请求/秒',
      '错误率',
      result.failed,
    )
    if (!process.argv.includes('--baseline')) await traces.sample(result.total)
  } finally {
    await lab.app.close()
    await pool.end()
  }
}

const order = process.argv.includes('--reverse') ? [4, 1] : [1, 4]
for (const max of process.argv.includes('--baseline') ? [1] : order) {
  await measure(max)
}
