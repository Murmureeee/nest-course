import assert from 'node:assert/strict'

import { z } from 'zod'

import { connect } from './database.ts'

const Plan = z.object({
  'Node Type': z.string(),
  'Plan Rows': z.number(),
  'Actual Rows': z.number(),
  'Local Hit Blocks': z.number(),
  'Local Read Blocks': z.number(),
})
const db = await connect()
try {
  await db.query('CREATE TEMP TABLE tickets (id int, status text, title text)')
  if (!process.argv.includes('--no-index')) {
    await db.query('CREATE INDEX status_idx ON tickets (status)')
  }
  for (const percent of [0.1, 95]) {
    await db.query('TRUNCATE pg_temp.tickets')
    await db.query(
      `INSERT INTO tickets
       SELECT i, CASE WHEN i % 1000 < $1 THEN 'open' ELSE 'closed' END, repeat('x', 80)
       FROM generate_series(1, 100000) AS i`,
      [percent * 10],
    )
    await db.query('ANALYZE tickets')
    const result = await db.query<{ 'QUERY PLAN': { Plan: unknown }[] }>(`
      EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON)
      SELECT title FROM tickets WHERE status = 'open'`)
    const plan = Plan.parse(result.rows[0]?.['QUERY PLAN'][0]?.Plan)
    assert.equal(plan['Actual Rows'], percent * 1000)
    console.log(
      percent + '%',
      plan['Node Type'],
      '估算',
      plan['Plan Rows'],
      '实际',
      plan['Actual Rows'],
      '本地缓冲块访问',
      plan['Local Hit Blocks'] + plan['Local Read Blocks'],
    )
  }
} finally {
  await db.end()
}
