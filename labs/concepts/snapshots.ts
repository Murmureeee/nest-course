import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

import { connect } from './database.ts'

const a = await connect()
const b = await connect()
const id = randomUUID()
async function read() {
  const result = await a.query<{ state: string }>('SELECT state FROM snapshots WHERE id = $1', [id])
  return result.rows[0]?.state
}

try {
  await a.query('CREATE TABLE IF NOT EXISTS snapshots (id uuid PRIMARY KEY, state text)')
  await a.query("INSERT INTO snapshots VALUES ($1, 'open')", [id])
  for (const level of ['READ COMMITTED', 'REPEATABLE READ']) {
    await b.query("UPDATE snapshots SET state = 'open' WHERE id = $1", [id])
    await a.query('BEGIN ISOLATION LEVEL ' + level)
    const first = await read()
    await b.query("UPDATE snapshots SET state = 'claimed' WHERE id = $1", [id])
    const second = await read()
    await a.query('COMMIT')
    const after = await read()
    assert.deepEqual(
      [first, second, after],
      ['open', level === 'READ COMMITTED' ? 'claimed' : 'open', 'claimed'],
    )
    console.log(level, first, second, after)
  }
} finally {
  await a.end()
  await b.query('DELETE FROM snapshots WHERE id = $1', [id])
  await b.end()
}
