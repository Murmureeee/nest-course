import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const cwd = resolve('examples/workhub-05')
let app: NestFastifyApplication
const ping = vi.fn().mockResolvedValue('PONG')
const get = vi.fn().mockResolvedValue('0')
const del = vi.fn().mockResolvedValue(1)
const query = vi.fn().mockResolvedValue([{ value: 1 }])
const withTenant = vi.fn()

beforeAll(async () => {
  if (!existsSync(resolve(cwd, 'dist/app.js'))) {
    execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'generate'], {
      cwd,
    })
    execFileSync(
      process.execPath,
      [resolve('node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json'],
      { cwd },
    )
  }
  const { AppModule } = await import('../examples/workhub-05/dist/app.module.js')
  const { PrismaService } = await import('../examples/workhub-05/dist/prisma/prisma.service.js')
  const { RedisService } = await import('../examples/workhub-05/dist/common/redis.module.js')
  const { ClaimNotices } = await import('../examples/workhub-05/dist/tickets/claim-notices.js')
  const { requestIdMiddleware } =
    await import('../examples/workhub-05/dist/common/request-id.middleware.js')
  const { mountDocs } = await import('../examples/workhub-05/dist/common/claim-api.js')
  const env = {
    DATABASE_URL: 'postgresql://unused/unused',
    JWT_SECRET: 'x'.repeat(32),
    NODE_ENV: 'test',
  }
  const module = await Test.createTestingModule({ imports: [AppModule.register({ env })] })
    .overrideProvider(PrismaService)
    .useValue({ $queryRaw: query, withTenant })
    .overrideProvider(RedisService)
    .useValue({ client: { ping, get, del } })
    .overrideProvider(ClaimNotices)
    .useValue({ enqueue: vi.fn() })
    .compile()
  app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter())
  app.use(requestIdMiddleware)
  mountDocs(app)
  await app.init()
})
afterAll(async () => {
  await app?.close()
})

describe('阶段 05 · 用替身验收应用边界', () => {
  it('匿名请求仍然受身份守卫拦截，正文和响应头中的请求编号一致', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/tickets',
      headers: { 'x-request-id': 'test-05' },
    })
    expect(res.statusCode).toBe(401)
    expect(res.headers['content-type']).toContain('application/problem+json')
    expect(res.json<unknown>()).toMatchObject({
      status: 401,
      requestId: 'test-05',
      instance: '/requests/test-05',
    })
    expect(res.headers['x-request-id']).toBe('test-05')
  })

  it('公开的 OpenAPI 文件声明领取成功和冲突的响应', async () => {
    const res = await app.inject('/openapi.json')
    expect(res.json<unknown>()).toMatchObject({
      paths: {
        '/api/tickets/{id}/claim': {
          post: {
            responses: {
              200: {
                content: {
                  'application/json': {
                    schema: { required: ['id', 'tenantId', 'assigneeId', 'status'] },
                  },
                },
              },
              409: {
                content: {
                  'application/problem+json': {
                    schema: {
                      required: ['type', 'title', 'status', 'detail', 'instance', 'requestId'],
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
  })

  it('Redis 暂时不可用时撤销就绪，存活仍然返回 200', async () => {
    expect((await app.inject('/ready')).statusCode).toBe(200)
    ping.mockRejectedValueOnce(new Error('internal-connection-details'))
    const res = await app.inject('/ready')
    expect(res.statusCode).toBe(503)
    expect(res.body).not.toContain('internal-connection-details')
    expect((await app.inject('/health')).statusCode).toBe(200)
  })

  it('零也是命中，失效操作只触碰本租户的键', async () => {
    const { OpenCountService } =
      await import('../examples/workhub-05/dist/tickets/open-count.service.js')
    const counter = app.get(OpenCountService)
    expect(await counter.read('nova')).toEqual({ count: 0, source: 'redis' })
    expect(get).toHaveBeenCalledWith('workhub:open:nova')
    expect(withTenant).not.toHaveBeenCalled()
    await counter.invalidate('acme')
    expect(del).toHaveBeenCalledExactlyOnceWith('workhub:open:acme')
  })
})
