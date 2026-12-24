import { randomBytes } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { once } from 'node:events'
import { connect, createServer } from 'node:tls'

// 同一进程的一次性预共享密钥，仅用于无公网、无证书的计时实验。
const psk = randomBytes(32)
const options = {
  minVersion: 'TLSv1.2',
  maxVersion: 'TLSv1.2',
  ciphers: 'PSK-AES128-GCM-SHA256',
} as const
let service = 0
const server = createServer(
  { ...options, pskCallback: (_socket, id) => (id === 'demo' ? psk : null) },
  (socket) => {
    socket.on('error', () => socket.destroy())
    socket.once('data', () => {
      const start = performance.now()
      setTimeout(() => {
        service = performance.now() - start
        socket.end('ok')
      }, 25)
    })
  },
)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('需要回环端口')
  const start = performance.now()
  const { address: host } = await lookup('localhost', { family: 4 })
  if (host !== '127.0.0.1') throw new Error('检查本机 localhost 的 IPv4 映射')
  const resolved = performance.now()
  const events = ['lookup']
  let connected = 0,
    secure = 0,
    first = 0,
    body = ''
  const socket = connect({
    ...options,
    host,
    port: address.port,
    pskCallback: () => ({ identity: 'demo', psk }),
    checkServerIdentity: () => undefined,
  })
  try {
    socket.setTimeout(3000, () => socket.destroy(new Error('本地握手或读取超时')))
    socket.once('connect', () => {
      connected = performance.now()
      events.push('connect')
    })
    socket.once('secureConnect', () => {
      secure = performance.now()
      events.push('secureConnect')
      socket.write('ping')
    })
    socket.on('data', (part: Buffer) => {
      if (!first) {
        first = performance.now()
        events.push('data')
      }
      body += part.toString('ascii')
    })
    await once(socket, 'end')
    events.push('end')
    const ms = {
      lookup: resolved - start,
      tcp: connected - resolved,
      tls: secure - connected,
      wait: first - secure,
      service,
    }
    console.log(JSON.stringify({ events, body, protocol: socket.getProtocol(), ms }))
  } finally {
    socket.destroy()
  }
} finally {
  server.close()
}
