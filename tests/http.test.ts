import { describe, expect, it } from 'vitest'

import { withServer } from '../examples/http/listen.ts'
import { forFetch } from '../examples/http/loopback.ts'
import { createUserServer } from '../examples/http/server.ts'

const user = { name: 'Ada', email: 'ada@example.org' }
const post = (origin: string, body: string, type = 'application/json') =>
  fetch(origin + '/api/v1/users', { method: 'POST', headers: { 'Content-Type': type }, body })

describe('用户目录的公共 HTTP 行为', () => {
  it('健康、单资源、分页与不存在的 ID', async () => {
    await withServer(createUserServer(), async (base) => {
      expect(await (await fetch(base + '/api/v1/health')).json()).toEqual({ status: 'ok' })
      const one = await fetch(base + '/api/v1/users/1')
      expect(await one.json()).toEqual({ id: '1', name: 'Lin', email: 'lin@example.org' })
      expect(await (await fetch(base + '/api/v1/users?page=2&pageSize=1')).json()).toEqual({
        items: [{ id: '2', name: 'Mei', email: 'mei@example.org' }],
        pagination: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
      })
      const missing = await fetch(base + '/api/v1/users/99')
      expect(missing.status).toBe(404)
      expect(missing.headers.get('content-type')).toContain('application/problem+json')
      expect(missing.headers.get('x-request-id')).toBeTruthy()
      expect(await missing.json()).toMatchObject({
        status: 404,
        code: 'USER_NOT_FOUND',
        requestId: missing.headers.get('x-request-id'),
      })
      expect(one.headers.get('x-request-id')).not.toBe(missing.headers.get('x-request-id'))
    })
  })
  it('创建、读回、去重与重启隔离', async () => {
    await withServer(createUserServer(), async (base) => {
      const body = JSON.stringify({ ...user, admin: true })
      const responses = await Promise.all([post(base, body), post(base, body)])
      expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409])
      const ok = responses.find((r) => r.ok)
      expect(ok?.headers.get('location')).toBe('/api/v1/users/3')
      expect(await ok?.json()).toEqual({ ...user, id: '3' })
      expect(await (await fetch(base + '/api/v1/users/3')).json()).toEqual({ ...user, id: '3' })
    })
    await withServer(createUserServer(), async (base) => {
      expect((await fetch(base + '/api/v1/users/3')).status).toBe(404)
    })
  })
  it('区分格式、大小、字段与媒体类型，拒绝回显敏感输入', async () => {
    await withServer(createUserServer(), async (base) => {
      expect((await post(base, '{')).status).toBe(400)
      expect((await post(base, '{}', 'text/plain')).status).toBe(415)
      expect((await post(base, '界'.repeat(6000))).status).toBe(413)
      const bad = await post(base, '{"email":"private-value"}')
      expect(bad.status).toBe(422)
      const problem: unknown = await bad.json()
      expect(problem).toMatchObject({
        code: 'VALIDATION_FAILED',
        errors: [{ field: 'name' }, { field: 'email' }],
      })
      expect(JSON.stringify(problem)).not.toContain('private-value')
    })
  })
  it('拒绝非法分页和不支持的方法', async () => {
    await withServer(createUserServer(), async (base) => {
      for (const query of [
        'page=0',
        'page=1&page=2',
        'pageSize=101',
        'page=2abc',
        'page=-2',
        'pageSize=',
        'page=1.5',
      ]) {
        expect((await fetch(base + '/api/v1/users?' + query)).status).toBe(400)
      }
      const res = await fetch(base + '/api/v1/users', { method: 'DELETE' })
      expect(res.status).toBe(405)
      expect(res.headers.get('allow')).toContain('POST')
    })
  })
})

it('临时监听先释放 Fetch 禁用端口，拿到可访问地址后才执行业务', async () => {
  const released: number[] = []
  const ports = [10080, 6667, 3100]
  const selected = await forFetch(async () => {
    const port = ports.shift()!
    return {
      port,
      close: async () => {
        released.push(port)
      },
    }
  })
  expect(selected.port).toBe(3100)
  expect(released).toEqual([10080, 6667])
  let calls = 0
  const failure = new Error('业务错误')
  await expect(
    withServer(createUserServer(), async () => {
      calls++
      throw failure
    }),
  ).rejects.toBe(failure)
  expect(calls).toBe(1)
})
