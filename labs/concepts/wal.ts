import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

import { connect } from './database.ts'

const db = await connect()
const id = randomUUID()
try {
  await db.query('CREATE TABLE IF NOT EXISTS notes (id uuid PRIMARY KEY, state text)')
  await db.query("INSERT INTO notes VALUES ($1, 'open')", [id])
  await db.query('BEGIN')
  const update = await db.query<{ 'QUERY PLAN': { Plan: { 'WAL Records': number } }[] }>(
    `EXPLAIN (ANALYZE, WAL, TIMING OFF, FORMAT JSON)
     UPDATE notes SET state = 'claimed' WHERE id = $1`,
    [id],
  )
  const records = update.rows[0]?.['QUERY PLAN'][0]?.Plan['WAL Records']
  const commit = process.argv.includes('--commit')
  await db.query(commit ? 'COMMIT' : 'ROLLBACK')
  const result = await db.query<{ state: string }>('SELECT state FROM notes WHERE id = $1', [id])
  console.log('更新产生的 WAL 记录', records, commit ? '提交后' : '回滚后', result.rows[0]?.state)
  assert.ok(records && records > 0)
  assert.equal(result.rows[0]?.state, commit ? 'claimed' : 'open')
  await db.query('DELETE FROM notes WHERE id = $1', [id])
} finally {
  await db.end()
}
