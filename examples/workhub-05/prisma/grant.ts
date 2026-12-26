import pg from 'pg'

// 限定在练习库。已存在的角色保留原密码和成员关系。
const password = process.env['APP_PASSWORD']
const connectionString = process.env['DATABASE_URL']
if (!connectionString || !password) throw new Error('需要 DATABASE_URL 和 APP_PASSWORD')

const client = new pg.Client({ connectionString })
await client.connect()
try {
  const existing = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'workhub_app'")
  if (existing.rowCount === 0) {
    const { rows } = await client.query<{ ddl: string }>(
      "SELECT format('CREATE ROLE workhub_app LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD %L', $1::text) AS ddl",
      [password],
    )
    if (!rows[0]) throw new Error('没有生成创建角色的 SQL')
    await client.query(rows[0].ddl)
  }
  await client.query(`
    GRANT USAGE ON SCHEMA public TO workhub_app;
    GRANT SELECT, INSERT ON audit_events TO workhub_app;
    GRANT SELECT, INSERT ON tenants, memberships TO workhub_app;
    GRANT SELECT, INSERT ON users TO workhub_app;
    GRANT SELECT, INSERT, UPDATE ON refresh_sessions, tickets TO workhub_app;
    REVOKE DELETE ON tickets FROM workhub_app;
  `)
} finally {
  await client.end()
}
