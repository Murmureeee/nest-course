import pg from 'pg'

// 专用的临时 PostgreSQL，不读取 WorkHub 的 .env。
export async function connect() {
  const client = new pg.Client({
    connectionString: 'postgresql://reader:only_local@127.0.0.1:55408/concepts',
    connectionTimeoutMillis: 3000,
    statement_timeout: 5000,
  })
  await client.connect()
  return client
}
