import { expect, it } from 'vitest'

import { target } from '../starter/target.ts'
import { users, lin, body, created, live, problem } from './http.ts'

it('P401 导入编译产物，工厂返回未监听的实例', async () => {
  const factory = await target()
  const app = await factory(() => {})
  try {
    expect(app.getHttpServer()).toHaveProperty('listening', false)
  } finally {
    await app.close()
  }
})
it('P402 健康路径、查询与未知路径，注入和端口分别重放', async () => {
  const factory = await target()
  const app = await factory(() => {})
  try {
    expect(app.getHttpAdapter().getType()).toBe('fastify')
    await app.init()
    for (const url of ['/api/v1/health', '/api/v1/health?verbose=1', '/missing']) {
      const res = await app.inject(url)
      expect(res.statusCode).toBe(url === '/missing' ? 404 : 200)
      if (res.statusCode === 200) expect(JSON.parse(res.body)).toEqual({ status: 'ok' })
    }
  } finally {
    await app.close()
  }
  await live(async (request) => {
    for (const query of ['', '?verbose=1'])
      expect(await request('/api/v1/health' + query)).toMatchObject({
        status: 200,
        body: { status: 'ok' },
      })
    expect((await request('/missing')).status).toBe(404)
  })
})
it('P403 在独立应用里读取同样的种子用户', async () => {
  for (let i = 0; i < 2; i++)
    await live(async (request) => {
      const res = await request(users + '/1')
      expect(res.status).toBe(200)
      expect(res.body).toEqual(lin)
    })
})
it('P404 分页、越界拒绝、并发只创建一次、按 Location 读回和隔离', async () => {
  await live(async (request) => {
    expect((await request(users + '?pageSize=1')).body).toEqual({
      items: [lin],
      pagination: { page: 1, pageSize: 1, total: 2, totalPages: 2 },
    })
    expect((await request(users + '?page=2')).body).toEqual({
      items: [],
      pagination: { page: 2, pageSize: 20, total: 2, totalPages: 1 },
    })
    for (const q of ['page=01', 'page=0', 'page=1&page=2', 'pageSize=101', 'page=9007199254740991'])
      expect((await request(users + '?' + q)).status, q).toBe(400)
    const pair = await Promise.all([request(users, body), request(users, body)])
    expect(pair.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409])
    const success = pair.find((r) => r.status === 201)!
    expect(success.body).toEqual(created)
    expect(success.headers.get('location')).toBe(users + '/3')
    expect((await request(users + '/3')).body).toEqual(created)
    expect((await request(users)).body).toMatchObject({ pagination: { total: 3 } })
    await live(async (other) => expect((await other(users + '/3')).status).toBe(404))
  })
})
it('P405 两个字段同时定位，坏输入不改变总数', () =>
  live(async (request) => {
    const fail = await request(users, JSON.stringify({ name: '  ', email: 'private-input' }))
    expect(fail.status).toBe(422)
    for (const [field, code] of [
      ['email', 'INVALID_EMAIL'],
      ['name', 'INVALID_NAME'],
    ])
      expect(fail.body['errors']).toContainEqual({
        field,
        code,
        message: expect.stringMatching(/\S/) as unknown,
      })
    expect(
      (await request(users, JSON.stringify({ name: 'a'.repeat(51), email: 'a@b.org' }))).status,
    ).toBe(422)
    expect((await request(users)).body).toMatchObject({ pagination: { total: 2 } })
  }))
it('P406 401、403 先于字段检查，不产生写入，ID 不重用', () =>
  live(async (request) => {
    const ids = new Set<string>()
    for (const role of ['', 'other', 'reader']) {
      const fail = await request(users, body, role)
      expect(fail.status).toBe(role === 'reader' ? 403 : 401)
      expect(fail.id).toBeTruthy()
      ids.add(fail.id!)
      if (fail.status === 401) expect(fail.headers.get('www-authenticate')).toBeTruthy()
    }
    expect(ids.size).toBe(3)
    expect((await request(users, '{}', 'reader')).status).toBe(403)
    expect((await request(users)).body).toMatchObject({ pagination: { total: 2 } })
    expect((await request(users, body)).status).toBe(201)
  }))
it('P407 严格编号和上下文身份，正文不能越权', () =>
  live(async (request, events) => {
    for (const id of ['0', '01', '1e2', '9007199254740993'])
      expect((await request(users + '/' + id)).status, id).toBe(400)
    expect((await request(users + '/99')).status).toBe(404)
    const res = await request(users, body)
    expect(res.status).toBe(201)
    expect(res.id).toBeTruthy()
    expect(events).toContainEqual({ id: res.id, step: 'created', actor: 'admin-1' })
  }))
it('P408 已进入拦截器的成功和失败各计时一次', () =>
  live(async (request, events) => {
    for (const [payload, role, status] of [
      [body, 'admin', 201],
      ['{}', 'admin', 422],
      ['{}', 'reader', 403],
    ] as const) {
      const res = await request(users, payload, role)
      expect(res.status).toBe(status)
      expect(res.id).toBeTruthy()
      const timing = events.filter((e) => e.id === res.id && e.step === 'end')
      expect(timing).toHaveLength(status === 403 ? 0 : 1)
      for (const t of timing) {
        expect(Number.isFinite(t.ms)).toBe(true)
        expect(t.ms).toBeGreaterThanOrEqual(0)
      }
    }
  }))
it('P409 问题正文、状态、头与 ID 一一对应', () =>
  live(async (request) => {
    problem(await request('/missing'), 404, 'RESOURCE_NOT_FOUND')
    problem(await request(users + '/99'), 404, 'USER_NOT_FOUND')
    problem(await request(users + '/01'), 400, 'BAD_REQUEST')
    problem(await request(users + '?page=0'), 400, 'INVALID_PAGINATION')
    problem(await request(users, '{'), 400, 'BAD_REQUEST')
    problem(await request(users, body, ''), 401, 'AUTH_REQUIRED')
    problem(await request(users, body, 'reader'), 403, 'PERMISSION_DENIED')
    problem(await request(users, '{}'), 422, 'VALIDATION_FAILED')
    problem(await request(users, body, 'admin', 'text/plain'), 415, 'UNSUPPORTED_MEDIA_TYPE')
    problem(await request(users, JSON.stringify('x'.repeat(16384))), 413, 'CONTENT_TOO_LARGE')
    expect((await request(users, body)).status).toBe(201)
    problem(
      await request(users, '{"name":"A","email":"ada@example.org"}'),
      409,
      'USER_EMAIL_ALREADY_EXISTS',
    )
  }))
