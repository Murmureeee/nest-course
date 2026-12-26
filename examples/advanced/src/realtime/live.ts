import { readFile } from 'node:fs/promises'

import { openLab } from '../lab.js'
import { Board, Changes } from './board.js'
import { Events } from './events.js'
import { Gateway } from './gateway.js'

const origin = 'http://127.0.0.1:15173'
const page = new URL('../../web/board.html', import.meta.url)

// 只在本机练习页提供一组短期凭证。业务请求仍经过 WorkHub 的三个守卫。
const lab = await openLab([Board, Events], [Changes, Gateway], {
  port: 15173,
  async setup(app) {
    const server = app.getHttpAdapter().getInstance()
    server.get('/', async (_request, reply) => {
      reply.header('X-Frame-Options', 'DENY').type('text/html; charset=utf-8')
      return readFile(page, 'utf8')
    })
    server.post('/exercise', async (request, reply) => {
      if (request.headers.origin !== origin || request.headers['x-workhub-demo'] !== 'new') {
        return reply.code(403).send()
      }
      reply.header('Cache-Control', 'no-store')
      const tenantId = await lab.tenant('acme')
      const lin = await lab.actor('lin', tenantId)
      const ticket = await lab.ticket(lin, '打印机没纸了')
      return { tenantId, token: lin.accessToken, ticketId: ticket.id }
    })
  },
})

console.log('打开本机练习页', lab.url)
console.log('按 Ctrl+C 结束练习。')
