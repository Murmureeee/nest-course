import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'

import pg from 'pg'

import { database, openLab } from '../lab.js'
import { ListCounter } from './counter.js'
import { List, POOL } from './list.js'
import { Traces } from './traces.js'

const counts = new ListCounter()
const pool = new pg.Pool({ connectionString: database, max: 4 })
const lab = await openLab([List], [Traces, { provide: POOL, useValue: pool }], {
  port: 59464,
  async setup(app) {
    const server = app.getHttpAdapter().getInstance()
    server.addHook('onResponse', async (request, reply) => {
      if (request.method === 'GET' && request.routeOptions.url === '/api/tickets')
        counts.record(reply.statusCode)
    })
    server.get('/metrics', async (_, reply) => {
      reply.type('text/plain; version=0.0.4; charset=utf-8')
      return counts.text()
    })
  },
})

try {
  const lin = await lab.actor('lin', await lab.tenant('bench'))
  async function sample() {
    const url = lab.url + '/api/tickets'
    for (let n = 0; n < 8; n++) {
      const response = await fetch(url, { headers: lin.headers })
      assert.equal(response.status, 200)
      await response.text()
    }
    const denied = await fetch(url + '?page=1')
    assert.equal(denied.status, 401)
    await denied.text()
    lab.app.get(Traces).exporter.reset()
    console.log(await (await fetch(lab.url + '/metrics')).text())
  }
  await sample()
  if (!process.argv.includes('--once')) {
    console.log('指标地址', lab.url + '/metrics')
    console.log('按回车再发一组，按 Ctrl+C 退出')
    const terminal = createInterface({ input: process.stdin })
    for await (const _ of terminal) await sample()
  }
} finally {
  await lab.app.close()
  await pool.end()
}
