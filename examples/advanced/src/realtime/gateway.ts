import { type IncomingMessage, Server } from 'node:http'

import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import { HttpAdapterHost } from '@nestjs/core'
import { WebSocket, WebSocketServer } from 'ws'
import { z } from 'zod'

import { TokenService } from '../../../workhub-05/dist/auth/token.service.js'
import { AppConfigService } from '../../../workhub-05/dist/config/config.service.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'

const Read = z.strictObject({ type: z.literal('status'), ticketId: z.uuid() })
const Subscribe = z.object({ token: z.string().min(1), tenantId: z.uuid() })
type Session = z.infer<typeof Subscribe> & { ready: boolean }

@Injectable()
export class Gateway implements OnModuleInit, OnModuleDestroy {
  private readonly sockets = new WebSocketServer({ noServer: true, maxPayload: 4096 })
  private readonly sessions = new Map<WebSocket, Session>()

  constructor(
    private readonly host: HttpAdapterHost,
    private readonly config: AppConfigService,
    private readonly tokens: TokenService,
    private readonly db: PrismaService,
  ) {}

  onModuleInit() {
    const server: unknown = this.host.httpAdapter.getHttpServer()
    if (!(server instanceof Server)) throw new Error('本实验需要 HTTP 服务')
    server.on('upgrade', (req: IncomingMessage, socket, head) => {
      if (req.url !== '/events' || req.headers.origin !== this.config.get('BROWSER_ORIGIN')) {
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
        return
      }
      this.sockets.handleUpgrade(req, socket, head, (client) => {
        const timer = setTimeout(() => client.close(1008, 'timeout'), 5000)
        client.on('error', () => client.terminate())
        client.on('close', () => {
          clearTimeout(timer)
          this.sessions.delete(client)
        })
        client.on('message', (data, binary) => {
          if (binary || !Buffer.isBuffer(data)) return client.close(1008)
          void this.receive(client, data.toString('utf8')).then(
            () => clearTimeout(timer),
            () => client.close(1008, 'denied'),
          )
        })
      })
    })
  }

  private async authorize(session: Session) {
    const { userId } = await this.tokens.verifyAccessToken(session.token)
    await this.db.membership.findUniqueOrThrow({
      where: { tenantId_userId: { tenantId: session.tenantId, userId } },
    })
  }

  private async receive(client: WebSocket, raw: string) {
    const payload: unknown = JSON.parse(raw)
    const request = Read.safeParse(payload)
    if (request.success) {
      await this.status(client, request.data.ticketId)
      return
    }

    this.sessions.delete(client)
    const session = { ...Subscribe.parse(payload), ready: false }
    this.sessions.set(client, session)
    await this.authorize(session)
    if (this.sessions.get(client) !== session) return
    session.ready = true
    client.send(JSON.stringify({ type: 'ready', tenantId: session.tenantId }))
  }

  private async status(client: WebSocket, ticketId: string) {
    const session = this.sessions.get(client)
    if (!session?.ready) throw new Error('请先订阅')
    await this.authorize(session)
    const { tenantId } = session
    const ticket = await this.db.withTenant(tenantId, (tx) =>
      tx.ticket.findFirstOrThrow({
        where: { id: ticketId, tenantId, deletedAt: null },
        select: { status: true },
      }),
    )
    if (this.sessions.get(client) === session && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: 'status', ticketId, status: ticket.status }))
    }
  }

  claimed(tenantId: string, ticketId: string) {
    return this.broadcast(tenantId, { type: 'ticket.claimed', ticketId })
  }

  added(tenantId: string, ticketId: string, id: string) {
    return this.broadcast(tenantId, { type: 'attachment.added', ticketId, id })
  }

  private async broadcast(
    tenantId: string,
    event: { type: string; ticketId: string; id?: string },
  ) {
    for (const [client, session] of this.sessions) {
      if (!session.ready || session.tenantId !== tenantId) continue
      try {
        await this.authorize(session)
        if (this.sessions.get(client) !== session || client.readyState !== WebSocket.OPEN) continue
        client.send(JSON.stringify(event))
      } catch {
        if (this.sessions.get(client) === session) client.close(1008, 'denied')
      }
    }
  }

  onModuleDestroy() {
    for (const client of this.sockets.clients) client.terminate()
    this.sockets.close()
  }
}
