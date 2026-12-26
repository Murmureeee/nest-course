import { setTimeout as delay } from 'node:timers/promises'

import Fastify from 'fastify'

import { Claim, Inbox } from './inbox.js'

const inbox = new Inbox()
const server = Fastify()

server.post('/notices', async (request, reply) => {
  const claim = Claim.safeParse(request.body)
  if (!claim.success) return reply.code(400).send({ error: '领取信息不完整' })
  const result = inbox.save(claim.data)
  if (process.argv.includes('--slow')) await delay(2000)
  return reply.code(201).send(result)
})
server.get('/notices', () => inbox.messages)

const url = await server.listen({ host: '127.0.0.1', port: 0 })
process.send?.(url)
process.once('disconnect', () => void server.close())
