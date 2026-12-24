import { once } from 'node:events'
import type { Server } from 'node:http'

import { forFetch } from '../nest/loopback.ts'

export async function withServer<T>(
  server: Server,
  run: (origin: string) => Promise<T>,
): Promise<T> {
  async function close() {
    if (!server.listening) return
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
  const { port } = await forFetch(async () => {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') {
      await close()
      throw new Error('需要 TCP 地址')
    }
    return { port: address.port, close }
  })
  try {
    return await run('http://127.0.0.1:' + port)
  } finally {
    await close()
  }
}
