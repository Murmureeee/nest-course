import { randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

import { addUser, initialUsers, problem, readUsers, type User } from './users.ts'

const maxBody = 16 * 1024

// #region create
async function create(req: IncomingMessage, users: User[], id: string) {
  if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    req.resume()
    return problem(415, 'UNSUPPORTED_MEDIA_TYPE', '请使用 application/json', id)
  }
  const chunks: Buffer[] = []
  let size = 0
  // 达到上限后停止缓存，继续消费剩余数据。教学服务器仅绑定本地回环地址。
  for await (const part of req) {
    if (!Buffer.isBuffer(part)) throw new Error('期望二进制请求体')
    size += part.length
    if (size <= maxBody) chunks.push(part)
  }
  if (size > maxBody) return problem(413, 'CONTENT_TOO_LARGE', '请求体超过 16 KiB', id)
  let value: unknown
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return problem(400, 'BAD_REQUEST', 'JSON 格式错误', id)
  }
  return addUser(users, value, id)
}
// #endregion create

// #region send
function send(res: ServerResponse, result: { status: number; body: unknown; location?: string }) {
  if (result.location) res.setHeader('location', result.location)
  res.statusCode = result.status
  res.setHeader(
    'content-type',
    result.status >= 400 ? 'application/problem+json' : 'application/json',
  )
  res.end(JSON.stringify(result.body))
}
// #endregion send

// #region dispatch
async function dispatch(req: IncomingMessage, res: ServerResponse, users: User[], id: string) {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (req.method === 'GET') return send(res, readUsers(users, url, id))
  const collection = url.pathname === '/api/v1/users'
  if (collection && req.method === 'POST') return send(res, await create(req, users, id))
  req.resume()
  if (
    !collection &&
    url.pathname !== '/api/v1/health' &&
    !/^\/api\/v1\/users\/[^/]+$/.test(url.pathname)
  )
    return send(res, problem(404, 'RESOURCE_NOT_FOUND', '找不到这个路径', id))
  res.setHeader('allow', collection ? 'GET, POST' : 'GET')
  return send(res, problem(405, 'METHOD_NOT_ALLOWED', '该路径不支持此方法', id))
}
// #endregion dispatch

// #region factory
export function createUserServer() {
  const users = initialUsers()
  return createServer({ requestTimeout: 10000 }, (req, res) => {
    const id = randomUUID()
    res.setHeader('x-request-id', id)
    res.setHeader('cache-control', 'no-store')
    dispatch(req, res, users, id).catch(() => {
      if (!res.headersSent && !res.destroyed)
        send(res, problem(500, 'INTERNAL_SERVER_ERROR', '内部错误', id))
      else res.destroy()
    })
  })
}
// #endregion factory
