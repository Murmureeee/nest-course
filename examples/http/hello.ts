import { createServer } from 'node:http'

// 先看最小路径。完整的查询、方法与错误处理在 server.ts 中。
export function createHello() {
  return createServer((req, res) => {
    const ok = req.method === 'GET' && req.url === '/api/v1/health'
    res.writeHead(ok ? 200 : 404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(ok ? { status: 'ok' } : { error: 'not found' }))
  })
}
if (import.meta.main)
  createHello().listen(3100, '127.0.0.1', () => {
    console.log('http://127.0.0.1:3100/api/v1/health')
  })
