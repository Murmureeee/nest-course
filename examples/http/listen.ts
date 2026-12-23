import { once } from 'node:events'
import type { Server } from 'node:http'

export async function withServer<T>(
  server: Server,
  run: (origin: string) => Promise<T>,
): Promise<T> {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('需要 TCP 地址')
    return await run('http://127.0.0.1:' + address.port)
  } finally {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
}
