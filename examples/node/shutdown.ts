import { once } from 'node:events'
import { createServer, get, type ServerResponse } from 'node:http'

import { withServer } from '../http/listen.ts'

async function simulate(stall: boolean) {
  let current: ServerResponse | undefined
  const server = createServer((_req, res) => {
    current = res
    res.write('a')
  })
  return withServer(server, async (origin) => {
    let received!: () => void
    const first = new Promise<void>((resolve) => {
      received = resolve
    })
    const response = new Promise<string>((resolve, reject) => {
      get(origin, { agent: false }, (res) => {
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (chunk: string) => {
          body += chunk
          received()
        })
        res.once('end', () => resolve(body))
        res.once('error', () => resolve('interrupted'))
      }).once('error', reject)
    })
    await Promise.race([first, response])
    const closed = once(server, 'close')
    server.close()
    let forced = false
    const deadline = setTimeout(() => {
      forced = true
      server.closeAllConnections()
    }, 200)
    try {
      if (!stall) current?.end('b')
      const [body] = await Promise.all([response, closed])
      return { listening: server.listening, body, forced }
    } finally {
      clearTimeout(deadline)
    }
  })
}
function timers() {
  return process.getActiveResourcesInfo().filter((item) => item === 'Timeout').length
}
const before = timers()
const leak = setInterval(() => {}, 10000)
const timerHeld = timers() > before
clearInterval(leak)
const timerReleased = timers() === before
console.log(
  JSON.stringify({
    timerHeld,
    timerReleased,
    normal: await simulate(false),
    stalled: await simulate(true),
  }),
)
