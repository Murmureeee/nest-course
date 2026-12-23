import { randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

import { problem } from '../../../examples/http/users.ts'

export interface Ticket {
  id: string
  title: string
  state: 'open' | 'closed'
}
export function seedTickets(): Ticket[] {
  return [
    { id: '1', title: '工位报修', state: 'open' },
    { id: '2', title: '门禁维修', state: 'closed' },
    { id: '3', title: '网络排查', state: 'open' },
  ]
}

function positiveInteger(query: URLSearchParams, name: string, fallback: number) {
  const values = query.getAll(name)
  if (!values.length) return fallback
  const text = values[0] ?? ''
  if (values.length !== 1 || !/^[1-9][0-9]*$/.test(text)) return undefined
  const n = Number(text)
  return Number.isSafeInteger(n) ? n : undefined
}
function list(tickets: Ticket[], query: URLSearchParams, rid: string) {
  const page = positiveInteger(query, 'page', 1)
  const pageSize = positiveInteger(query, 'pageSize', 20)
  const state = query.get('state')
  if (
    !page ||
    !pageSize ||
    pageSize > 100 ||
    !Number.isSafeInteger(page * pageSize) ||
    query.getAll('state').length > 1 ||
    (state !== null && state !== 'open' && state !== 'closed')
  )
    return problem(400, 'BAD_REQUEST', '请检查分页与状态参数', rid)
  // 过滤后的集合决定总数和偏移量。页码越界依旧返回空数组。
  const matching = state === null ? tickets : tickets.filter((t) => t.state === state)
  const start = (page - 1) * pageSize
  const pagination = {
    page,
    pageSize,
    total: matching.length,
    totalPages: Math.ceil(matching.length / pageSize),
  }
  return { status: 200, body: { items: matching.slice(start, start + pageSize), pagination } }
}
async function create(req: IncomingMessage, tickets: Ticket[], rid: string) {
  if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    req.resume()
    return problem(415, 'UNSUPPORTED_MEDIA_TYPE', '要求 JSON', rid)
  }
  const chunks: Buffer[] = []
  let bytes = 0
  for await (const part of req) {
    if (!Buffer.isBuffer(part)) throw new Error('需要二进制数据流')
    bytes += part.length
    if (bytes <= 16384) chunks.push(part)
  }
  if (bytes > 16384) return problem(413, 'CONTENT_TOO_LARGE', '工单正文过长', rid)
  let input: unknown
  try {
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return problem(400, 'BAD_REQUEST', '无法解析 JSON', rid)
  }
  const title =
    input && typeof input === 'object' && 'title' in input && typeof input.title === 'string'
      ? input.title.trim()
      : ''
  if (!title || title.length > 80) {
    const result = problem(422, 'VALIDATION_FAILED', '请检查工单标题', rid)
    return {
      ...result,
      body: {
        ...result.body,
        errors: [{ field: 'title', code: 'INVALID_TITLE', message: '请填写 1 到 80 个字符' }],
      },
    }
  }
  // 这里尚无删除操作，数组长度可以用于本次练习。换成持久化存储后需数据库约束。
  if (tickets.some((t) => t.title === title))
    return problem(409, 'TICKET_TITLE_EXISTS', '已存在同名工单', rid)
  const ticket: Ticket = { id: String(tickets.length + 1), state: 'open', title }
  tickets.push(ticket)
  return { status: 201, body: ticket, location: '/api/v1/tickets/' + ticket.id }
}
function reply(res: ServerResponse, result: { status: number; body: unknown; location?: string }) {
  if (result.location) res.setHeader('location', result.location)
  res.writeHead(result.status, {
    'content-type': result.status >= 400 ? 'application/problem+json' : 'application/json',
  })
  res.end(JSON.stringify(result.body))
}
export function createTicketServer() {
  const tickets = seedTickets()
  return createServer((req, res) => {
    const rid = randomUUID()
    res.setHeader('x-request-id', rid)
    res.setHeader('cache-control', 'no-store')
    const url = new URL('http://localhost' + (req.url ?? '/'))
    const collection = url.pathname === '/api/v1/tickets'
    const match = /^\/api\/v1\/tickets\/([^/]+)$/.exec(url.pathname)
    if (req.method === 'POST' && collection) {
      create(req, tickets, rid)
        .then((result) => reply(res, result))
        .catch(() => {
          if (!res.headersSent && !res.destroyed)
            reply(res, problem(500, 'INTERNAL_SERVER_ERROR', '内部错误', rid))
          else res.destroy()
        })
      return
    }
    req.resume()
    if (!collection && !match)
      return reply(res, problem(404, 'RESOURCE_NOT_FOUND', '路径不存在', rid))
    if (req.method !== 'GET') {
      res.setHeader('allow', collection ? 'GET, POST' : 'GET')
      return reply(res, problem(405, 'METHOD_NOT_ALLOWED', '方法不支持', rid))
    }
    if (collection) return reply(res, list(tickets, url.searchParams, rid))
    const item = tickets.find((t) => t.id === match?.[1])
    return reply(
      res,
      item ? { status: 200, body: item } : problem(404, 'TICKET_NOT_FOUND', '工单不存在', rid),
    )
  })
}
