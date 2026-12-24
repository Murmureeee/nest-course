import { request, type IncomingMessage } from 'node:http'
import { text } from 'node:stream/consumers'

import { expect } from 'vitest'

export const daily = '/api/v1/archives/daily'
export function send(base: string, path = daily, method = 'GET') {
  return new Promise<IncomingMessage>((resolve, reject) => {
    const req = request(base, { method, path, agent: false }, resolve)
    req.once('error', reject)
    req.setTimeout(3000, () => req.destroy(new Error('3 秒无数据，检查是否等到源结束才响应')))
    req.end()
  })
}
export async function checkProblem(res: IncomingMessage, status: number, code: string) {
  expect(res.statusCode).toBe(status)
  const body = await text(res)
  expect(res.headers['content-type']).toContain('application/problem+json')
  const id = res.headers['x-request-id']
  expect(id).toBeTruthy()
  const error: unknown = JSON.parse(body)
  expect(error).toMatchObject({ status, code, requestId: id })
  expect(error).toHaveProperty('title', expect.stringMatching(/\S/))
  expect(error).toHaveProperty('type', expect.stringMatching(/^[a-z][a-z0-9+.-]*:\S+$/i))
  expect(body).not.toContain('private-sample')
  return id
}
