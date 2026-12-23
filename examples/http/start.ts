import { createUserServer } from './server.ts'
const port = Number(process.env['PORT'] ?? 3100)
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error('PORT 需要是 1 到 65535 的整数')
const server = createUserServer()
server.listen(port, '127.0.0.1', () =>
  console.log('用户目录已启动 http://127.0.0.1:' + port + '/api/v1/users'),
)
process.once('SIGINT', () => server.close())
