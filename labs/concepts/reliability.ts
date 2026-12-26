import assert from 'node:assert/strict'
import { createServer } from 'node:http'

import { withServer } from '../../examples/http/listen.ts'
import { connect } from './database.ts'

const db = await connect()
type Fault = 'before' | 'after' | 'none'
let fault: Fault = 'none'

// 单人、单连接、顺序重试。两张临时表只存在于本次实验。
async function claim(id: string, key: string) {
  await db.query('BEGIN')
  try {
    const receipt = await db.query<{ ticket: string }>(
      'SELECT ticket FROM receipts WHERE actor = $1 AND request_key = $2',
      ['lin', key],
    )
    const saved = receipt.rows[0]
    if (saved) {
      await db.query('COMMIT')
      return saved.ticket === id ? 'replayed' : 'key-mismatch'
    }

    const result = await db.query(
      "UPDATE tickets SET owner = 'lin' WHERE id = $1 AND owner IS NULL",
      [id],
    )
    if (result.rowCount === 0) {
      await db.query('ROLLBACK')
      return 'taken'
    }
    await db.query("INSERT INTO receipts VALUES ('lin', $1, $2)", [key, id])
    if (fault === 'before') {
      await db.query('ROLLBACK')
      return 'disconnect'
    }
    await db.query('COMMIT')
    return fault === 'after' ? 'disconnect' : 'claimed'
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
}

const server = createServer((req, res) => {
  const key = req.headers['idempotency-key']
  if (req.method !== 'POST' || typeof key !== 'string') {
    res.writeHead(400).end()
    return
  }
  const id = req.url?.slice(1) ?? ''
  void claim(id, key).then(
    (result) => {
      if (result === 'disconnect') {
        res.destroy()
        return
      }
      const status = result === 'claimed' || result === 'replayed' ? 200 : 409
      res.writeHead(status).end(result)
    },
    (error: unknown) => {
      console.error(error)
      res.writeHead(500).end()
    },
  )
})

try {
  await db.query('CREATE TEMP TABLE tickets (id text PRIMARY KEY, owner text)')
  await db.query(
    'CREATE TEMP TABLE receipts (actor text, request_key text, ticket text, PRIMARY KEY(actor, request_key))',
  )
  await withServer(server, async (origin) => {
    async function send(id: string, key: string) {
      const response = await fetch(origin + '/' + id, {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        signal: AbortSignal.timeout(5000),
      })
      return response.status + ' ' + (await response.text())
    }

    for (const point of ['before', 'after'] as const) {
      const key = 'request-' + point
      await db.query('INSERT INTO tickets(id) VALUES ($1)', [point])
      fault = point
      await assert.rejects(send(point, key), TypeError)
      fault = 'none'
      const { rows } = await db.query<{ owner: string | null }>(
        'SELECT owner FROM tickets WHERE id = $1',
        [point],
      )
      assert.equal(rows[0]?.owner, point === 'before' ? null : 'lin')
      const receipt = await db.query(
        'SELECT ticket FROM receipts WHERE actor = $1 AND request_key = $2',
        ['lin', key],
      )
      assert.equal(receipt.rowCount, point === 'before' ? 0 : 1)
      console.log(point, '未收到响应', '重试前领取人', rows[0]?.owner, '回执数', receipt.rowCount)
      if (process.argv.includes('--once')) continue
      const retry = await send(point, key)
      const another = await send(point, key + '-new')
      const mismatch = await send('other', key)
      assert.equal(retry, point === 'before' ? '200 claimed' : '200 replayed')
      assert.equal(another, '409 taken')
      assert.equal(mismatch, '409 key-mismatch')
      console.log(point, retry, another, mismatch)
    }
  })
} finally {
  await db.end()
}
