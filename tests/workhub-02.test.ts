import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { BadRequestException, ConflictException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { beforeAll, describe, expect, it, vi } from 'vitest'

interface TicketEvent {
  type: 'created' | 'claimed'
  ticketId: string
  actorId: string
}

interface RequestLog {
  requestId: string
  method: string
  url: string
  ms: number
}

interface Workhub02Exports {
  createApp: (options?: {
    env?: Record<string, string | undefined>
    logger?: (entry: RequestLog) => void
  }) => Promise<NestFastifyApplication>
  parseAppConfig: (raw: Record<string, string | undefined>) => {
    NODE_ENV: string
    APP_NAME: string
    HOST: string
    PORT: number
    REQUEST_TIMEOUT_MS: number
  }
  TICKET_NOTIFIER: symbol
  InMemoryTicketNotifier: new () => { events: TicketEvent[] }
  TicketsService: new (...args: never[]) => {
    create: (
      dto: {
        title: string
        description: string
        priority: 'low' | 'medium' | 'high'
        assigneeId?: string
      },
      actorId?: string,
    ) => { id: string; title: string; createdBy: string; status: string }
    claim: (
      id: string,
      assigneeId: string,
      actorId?: string,
    ) => { status: string; assigneeId: string | null }
  }
  UsersService: new () => { findById: (id: string) => unknown }
}

let loaded: Workhub02Exports

beforeAll(async () => {
  execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '-p', 'examples/workhub-02/tsconfig.json'],
    { stdio: 'inherit' },
  )
  const load = <T>(file: string) =>
    import(pathToFileURL(resolve('examples/workhub-02/dist', file)).href) as Promise<T>
  const [appMod, cfgMod, notifierMod, ticketsMod, usersMod] = await Promise.all([
    load<Pick<Workhub02Exports, 'createApp'>>('app.js'),
    load<Pick<Workhub02Exports, 'parseAppConfig'>>('config/config.schema.js'),
    load<Pick<Workhub02Exports, 'TICKET_NOTIFIER' | 'InMemoryTicketNotifier'>>(
      'tickets/ticket-notifier.js',
    ),
    load<Pick<Workhub02Exports, 'TicketsService'>>('tickets/tickets.service.js'),
    load<Pick<Workhub02Exports, 'UsersService'>>('users/users.service.js'),
  ])
  loaded = {
    ...appMod,
    ...cfgMod,
    ...notifierMod,
    ...ticketsMod,
    ...usersMod,
  }
})

describe('WorkHub 阶段 02 · 单元测试（@nestjs/testing + Mock）', () => {
  it('用 Test.createTestingModule 隔离测试 TicketsService 并替换依赖', async () => {
    const notify = vi.fn()
    const findById = vi.fn((id: string) => (id === '1' ? { id: '1', name: 'Lin' } : undefined))

    const moduleRef = await Test.createTestingModule({
      providers: [
        loaded.TicketsService,
        { provide: loaded.UsersService, useValue: { findById } },
        { provide: loaded.TICKET_NOTIFIER, useValue: { notify } },
      ],
    }).compile()

    const service = moduleRef.get(loaded.TicketsService)

    const created = service.create(
      { title: '网络波动', description: '', priority: 'high' },
      'user-42',
    )
    expect(created).toMatchObject({
      id: '3',
      title: '网络波动',
      createdBy: 'user-42',
      status: 'open',
    })
    expect(notify).toHaveBeenCalledWith({ type: 'created', ticketId: '3', actorId: 'user-42' })

    expect(() =>
      service.create({ title: '非法指派', description: '', priority: 'low', assigneeId: '999' }),
    ).toThrow(BadRequestException)

    const claimed = service.claim('1', '1', 'agent-1')
    expect(claimed).toMatchObject({ status: 'in_progress', assigneeId: '1' })
    expect(() => service.claim('1', '1', 'agent-1')).toThrow(ConflictException)

    expect(notify.mock.calls).toEqual([
      [{ type: 'created', ticketId: '3', actorId: 'user-42' }],
      [{ type: 'claimed', ticketId: '1', actorId: 'agent-1' }],
    ])

    await moduleRef.close()
  })

  it('环境变量不合法时在启动配置解析阶段立即报错', () => {
    expect(() => loaded.parseAppConfig({ PORT: 'abc' })).toThrow(/环境变量配置无效/)
    expect(loaded.parseAppConfig({ NODE_ENV: 'test', PORT: '4000' })).toMatchObject({
      NODE_ENV: 'test',
      PORT: 4000,
      APP_NAME: 'workhub',
    })
  })
})

describe('WorkHub 阶段 02 · 请求生命周期与 e2e 测试', () => {
  it('同一进程里的两个应用各读各的配置，测试缺省项由 Zod 补齐', async ({ onTestFinished }) => {
    vi.stubEnv('APP_NAME', 'demo')
    vi.stubEnv('PORT', '3301')
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('HOST', '127.0.0.1')
    vi.stubEnv('REQUEST_TIMEOUT_MS', '5000')
    vi.stubEnv('EXTRA', 'outside')
    onTestFinished(() => {
      vi.unstubAllEnvs()
    })

    const dev = await loaded.createApp()
    onTestFinished(() => dev.close())
    const test = await loaded.createApp({ env: { NODE_ENV: 'test' } })
    onTestFinished(() => test.close())

    const devConfig = dev.get(ConfigService)
    const testConfig = test.get(ConfigService)
    expect(devConfig.get('APP_NAME')).toBe('demo')
    expect(devConfig.get('PORT')).toBe(3301)
    expect(testConfig.get('APP_NAME')).toBe('workhub')
    expect(testConfig.get('PORT')).toBe(3000)
    expect(testConfig.get('EXTRA')).toBeUndefined()
    expect(test.get(loaded.TICKET_NOTIFIER)).toBeInstanceOf(loaded.InMemoryTicketNotifier)
    expect(dev.get(loaded.TICKET_NOTIFIER)).not.toBeInstanceOf(loaded.InMemoryTicketNotifier)
    expect(process.env['NODE_ENV']).toBe('development')
  })

  async function withApp(run: (app: NestFastifyApplication, logs: RequestLog[]) => Promise<void>) {
    const logs: RequestLog[] = []
    const app = await loaded.createApp({
      env: { NODE_ENV: 'test', APP_NAME: 'workhub-test' },
      logger: (entry) => logs.push(entry),
    })
    await app.init()
    await app.getHttpAdapter().getInstance().ready()
    try {
      await run(app, logs)
    } finally {
      await app.close()
    }
  }

  it('关闭后拒绝改标题，数据仍保留原值', async () => {
    await withApp(async (app) => {
      const url = '/api/tickets/1'
      const headers = { 'x-role': 'agent' }
      const before = await app.inject({ method: 'GET', url })
      const original = before.json<{ title: string }>().title
      const close = await app.inject({
        method: 'PATCH',
        url,
        headers,
        payload: { status: 'closed' },
      })
      expect(close.statusCode).toBe(200)
      const change = await app.inject({
        method: 'PATCH',
        url,
        headers,
        payload: { title: '偷偷改名' },
      })
      expect(change.statusCode).toBe(409)
      const after = await app.inject({ method: 'GET', url })
      expect(after.json()).toMatchObject({ title: original, status: 'closed' })
    })
  })

  it('同一份无效正文先过角色判断，放行后仍保留两条校验提示', async () => {
    await withApp(async (app, logs) => {
      const payload = { title: '', priority: 'h' }
      const submit = (headers: Record<string, string>) =>
        app.inject({ method: 'POST', url: '/api/tickets', payload, headers })
      const refused = await submit({ 'x-request-id': 'early' })
      expect(refused.statusCode).toBe(401)
      const invalid = await submit({ 'x-request-id': 'late', 'x-role': 'member' })
      expect(invalid.statusCode).toBe(400)
      expect(invalid.json()).toMatchObject({
        requestId: 'late',
        message: [expect.stringContaining('title'), expect.stringContaining('priority')],
      })
      expect(logs.map((entry) => entry.requestId)).toEqual(['late'])
      expect(app.get<{ events: TicketEvent[] }>(loaded.TICKET_NOTIFIER).events).toEqual([])
    })
  })

  it('验证 Config、X-Request-Id 中间件、Guard、PositiveIdPipe、拦截器顺序与统一异常格式', async () => {
    await withApp(async (app, logs) => {
      // 1. 公开接口 /health 读取配置并附带 X-Request-Id
      const health = await app.inject({ method: 'GET', url: '/health' })
      expect(health.statusCode).toBe(200)
      expect(health.headers['x-request-id']).toBeTruthy()
      expect(health.json()).toEqual({ status: 'ok', service: 'workhub-test', env: 'test' })

      // 2. 缺 X-Role 访问受保护写接口 -> 401（被 Guard 拦住，不进入 Interceptor！）
      const noRole = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        headers: { 'x-request-id': 'req-401' },
        payload: { title: '测试工单' },
      })
      expect(noRole.statusCode).toBe(401)
      expect(noRole.headers['x-request-id']).toBe('req-401')
      expect(noRole.json()).toMatchObject({
        statusCode: 401,
        path: '/api/tickets',
        requestId: 'req-401',
      })
      expect(logs.some((entry) => entry.requestId === 'req-401')).toBe(false)

      // 3. 普通成员尝试删除工单 -> 403（同样不进入 Interceptor）
      const forbidden = await app.inject({
        method: 'DELETE',
        url: '/api/tickets/1',
        headers: { 'x-role': 'member', 'x-request-id': 'req-403' },
      })
      expect(forbidden.statusCode).toBe(403)
      expect(forbidden.json()).toMatchObject({ statusCode: 403, requestId: 'req-403' })
      expect(logs.some((entry) => entry.requestId === 'req-403')).toBe(false)

      // 4. PositiveIdPipe 拒绝前导零 "01" -> 400（经过了 Interceptor，留下耗时日志）
      const badId = await app.inject({
        method: 'GET',
        url: '/api/tickets/01',
        headers: { 'x-request-id': 'req-bad-id' },
      })
      expect(badId.statusCode).toBe(400)
      expect(badId.json()).toMatchObject({ statusCode: 400, requestId: 'req-bad-id' })
      expect(logs.some((entry) => entry.requestId === 'req-bad-id')).toBe(true)

      // 5. 合法角色创建工单 -> 201，记录 @CurrentActor() 并触发 InMemoryTicketNotifier
      const created = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        headers: { 'x-role': 'member', 'x-actor-id': 'u-9', 'x-request-id': 'req-create' },
        payload: { title: '茶水间咖啡机报修' },
      })
      expect(created.statusCode).toBe(201)
      expect(created.json()).toMatchObject({ id: '3', createdBy: 'u-9', title: '茶水间咖啡机报修' })
      expect(logs.some((entry) => entry.requestId === 'req-create' && entry.ms >= 0)).toBe(true)

      const notifier = app.get<{ events: TicketEvent[] }>(loaded.TICKET_NOTIFIER)
      expect(notifier.events).toContainEqual({
        type: 'created',
        ticketId: '3',
        actorId: 'u-9',
      })

      // 6. admin 删除工单 -> 204
      const deleted = await app.inject({
        method: 'DELETE',
        url: '/api/tickets/3',
        headers: { 'x-role': 'admin' },
      })
      expect(deleted.statusCode).toBe(204)
    })
  })
})
