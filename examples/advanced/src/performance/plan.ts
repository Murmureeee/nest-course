import { openLab } from '../lab.js'

const lab = await openLab([], [])
try {
  const tenantId = await lab.tenant('bench')
  const plan = await lab.db.withTenant(
    tenantId,
    (tx) =>
      tx.$queryRaw<{ 'QUERY PLAN': string }[]>`
      EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)
      SELECT id, title, tenant_id AS "tenantId" FROM tickets
      WHERE tenant_id = ${tenantId}::uuid AND deleted_at IS NULL
      ORDER BY created_at DESC, id DESC LIMIT 20`,
  )
  for (const row of plan) console.log(row['QUERY PLAN'])
} finally {
  await lab.app.close()
}
