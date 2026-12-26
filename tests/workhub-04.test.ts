import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { StandardSchemaValidationPipe } from '@nestjs/common'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'
import { Test } from '@nestjs/testing'
import { beforeAll, describe, expect, it } from 'vitest'

interface FakeUser {
  id: string
  name: string
  email: string
  passwordHash: string
  createdAt: Date
}

interface FakeTenant {
  id: string
  name: string
  slug: string
}

interface FakeMembership {
  id: string
  tenantId: string
  userId: string
  role: 'owner' | 'admin' | 'agent' | 'member'
}

interface FakeSession {
  id: string
  userId: string
  familyId: string
  tokenHash: string
  expiresAt: Date
  revokedAt: Date | null
}

interface FakeTicket {
  id: string
  tenantId: string
  title: string
  description: string
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  createdById: string
  assigneeId: string | null
  createdAt: Date
  updatedAt: Date
}

function createFakeAuthPrisma() {
  const users: FakeUser[] = []
  const tenants: FakeTenant[] = []
  const memberships: FakeMembership[] = []
  const sessions: FakeSession[] = []
  const tickets: FakeTicket[] = []
  const rlsLog: string[] = []
  let tick = 1000
  const nextTime = () => new Date(Date.UTC(2026, 0, 10, 9, 0, 0, tick++))

  const createTenantScopedTx = (activeTenantId: string) => ({
    ticket: {
      count: async ({ where }: { where: { tenantId: string; status?: FakeTicket['status'] } }) =>
        tickets.filter(
          (row) =>
            row.tenantId === activeTenantId &&
            row.tenantId === where.tenantId &&
            (!where.status || row.status === where.status),
        ).length,
      groupBy: async ({ where }: { where: { tenantId: string } }) => {
        const counts = new Map<FakeTicket['status'], number>()
        for (const row of tickets) {
          if (row.tenantId !== activeTenantId || row.tenantId !== where.tenantId) continue
          counts.set(row.status, (counts.get(row.status) ?? 0) + 1)
        }
        return Array.from(counts, ([status, n]) => ({ status, _count: { _all: n } }))
      },
      findMany: async ({
        where,
        skip = 0,
        take,
      }: {
        where: { tenantId?: string; status?: FakeTicket['status'] }
        take: number
        skip?: number
      }) =>
        tickets
          // 模拟 PostgreSQL RLS：强制只返回与 activeTenantId 匹配的行
          .filter(
            (t) =>
              t.tenantId === activeTenantId &&
              (!where.tenantId || t.tenantId === where.tenantId) &&
              (!where.status || t.status === where.status),
          )
          .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(skip, skip + take),
      findFirst: async ({ where }: { where: { id: string; tenantId?: string } }) =>
        tickets.find(
          (t) =>
            t.tenantId === activeTenantId &&
            t.id === where.id &&
            (!where.tenantId || t.tenantId === where.tenantId),
        ) ?? null,
      findUniqueOrThrow: async ({ where }: { where: { id: string } }) => {
        const found = tickets.find((t) => t.tenantId === activeTenantId && t.id === where.id)
        if (!found) throw Object.assign(new Error('Not found'), { code: 'P2025' })
        return found
      },
      create: async ({
        data,
      }: {
        data: {
          tenantId: string
          title: string
          description: string
          priority: FakeTicket['priority']
          status: FakeTicket['status']
          createdById: string
        }
      }) => {
        // 模拟 RLS WITH CHECK：禁止写入其他租户的 tenantId
        if (data.tenantId !== activeTenantId) {
          throw new Error('RLS WITH CHECK violation')
        }
        const now = nextTime()
        const t: FakeTicket = {
          id: randomUUID(),
          ...data,
          assigneeId: null,
          createdAt: now,
          updatedAt: now,
        }
        tickets.push(t)
        return t
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: {
          id: string
          tenantId: string
          status: FakeTicket['status'] | { not: FakeTicket['status'] }
        }
        data: Partial<
          Pick<FakeTicket, 'title' | 'description' | 'priority' | 'status' | 'assigneeId'>
        >
      }) => {
        const matches = tickets.filter(
          (t) =>
            t.tenantId === activeTenantId &&
            t.id === where.id &&
            (!where.tenantId || t.tenantId === where.tenantId) &&
            (typeof where.status === 'string'
              ? t.status === where.status
              : t.status !== where.status.not),
        )
        for (const t of matches) {
          Object.assign(t, data, { updatedAt: nextTime() })
        }
        return { count: matches.length }
      },
      deleteMany: async ({ where }: { where: { id: string; tenantId?: string } }) => {
        const idx = tickets.findIndex(
          (t) =>
            t.tenantId === activeTenantId &&
            t.id === where.id &&
            (!where.tenantId || t.tenantId === where.tenantId),
        )
        if (idx === -1) return { count: 0 }
        tickets.splice(idx, 1)
        return { count: 1 }
      },
    },
  })

  const tables = {
    user: {
      create: async ({
        data,
        select,
      }: {
        data: { name: string; email: string; passwordHash: string }
        select?: Partial<Record<keyof FakeUser, boolean>>
      }) => {
        if (users.some((u) => u.email === data.email)) {
          throw Object.assign(new Error('Unique email'), { code: 'P2002' })
        }
        const u: FakeUser = { id: randomUUID(), ...data, createdAt: nextTime() }
        users.push(u)
        // 和真实查询一样，没写 select 就返回所有标量字段。由被测服务决定公开哪些字段。
        if (!select) return u
        return Object.fromEntries(
          Object.entries(u).filter(([key]) => select[key as keyof FakeUser]),
        )
      },
      findUnique: async ({ where }: { where: { email: string } }) =>
        users.find((u) => u.email === where.email) ?? null,
    },
    membership: {
      findUnique: async ({
        where,
      }: {
        where: { tenantId_userId: { tenantId: string; userId: string } }
      }) =>
        memberships.find(
          (m) =>
            m.tenantId === where.tenantId_userId.tenantId &&
            m.userId === where.tenantId_userId.userId,
        ) ?? null,
      findMany: async ({ where }: { where: { userId: string } }) =>
        memberships
          .filter((m) => m.userId === where.userId)
          .map((m) => {
            const tenant = tenants.find((t) => t.id === m.tenantId)!
            return { role: m.role, tenant }
          }),
    },
    refreshSession: {
      create: async ({
        data,
      }: {
        data: { userId: string; familyId: string; tokenHash: string; expiresAt: Date }
      }) => {
        const s: FakeSession = { id: randomUUID(), ...data, revokedAt: null }
        sessions.push(s)
        return s
      },
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const s = sessions.find((row) => row.tokenHash === where.tokenHash)
        if (!s) return null
        const u = users.find((row) => row.id === s.userId)!
        return { ...s, user: { id: u.id, email: u.email } }
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: {
          id?: string
          familyId?: string
          tokenHash?: string
          userId?: string
          revokedAt: null
          expiresAt?: { gt: Date }
        }
        data: { revokedAt: Date }
      }) => {
        const matches = sessions.filter(
          (s) =>
            s.revokedAt === null &&
            (!where.expiresAt || s.expiresAt > where.expiresAt.gt) &&
            (!where.id || s.id === where.id) &&
            (!where.userId || s.userId === where.userId) &&
            (!where.familyId || s.familyId === where.familyId) &&
            (!where.tokenHash || s.tokenHash === where.tokenHash),
        )
        for (const s of matches) s.revokedAt = data.revokedAt
        return { count: matches.length }
      },
    },
  }

  return {
    tenants,
    memberships,
    rlsLog,
    ...tables,
    $disconnect: async () => {},
    $transaction: async <T>(fn: (tx: typeof tables) => Promise<T>): Promise<T> => fn(tables),
    withTenant: async <T>(
      tenantId: string,
      fn: (tx: ReturnType<typeof createTenantScopedTx>) => Promise<T>,
    ): Promise<T> => {
      rlsLog.push(tenantId)
      return fn(createTenantScopedTx(tenantId))
    },
  }
}

interface Workhub04Modules {
  AppModule: { register: (options?: { env?: Record<string, string | undefined> }) => unknown }
  PrismaService: new (...args: never[]) => unknown
  requestIdMiddleware: (req: unknown, res: unknown, next: () => void) => void
  tenantContextMiddleware: (req: unknown, res: unknown, next: () => void) => void
  hashPassword: (plain: string) => Promise<string>
  verifyPassword: (plain: string, stored: string) => Promise<boolean>
}

let loaded: Workhub04Modules

beforeAll(async () => {
  execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'generate'], {
    cwd: resolve('examples/workhub-04'),
    stdio: 'inherit',
  })
  execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '-p', 'examples/workhub-04/tsconfig.json'],
    { stdio: 'inherit' },
  )
  const load = <T>(file: string) =>
    import(pathToFileURL(resolve('examples/workhub-04/dist', file)).href) as Promise<T>
  const [appMod, prismaMod, ridMod, tcMod, pwMod] = await Promise.all([
    load<Pick<Workhub04Modules, 'AppModule'>>('app.module.js'),
    load<Pick<Workhub04Modules, 'PrismaService'>>('prisma/prisma.service.js'),
    load<Pick<Workhub04Modules, 'requestIdMiddleware'>>('common/request-id.middleware.js'),
    load<Pick<Workhub04Modules, 'tenantContextMiddleware'>>('common/tenant-context.js'),
    load<Pick<Workhub04Modules, 'hashPassword' | 'verifyPassword'>>('auth/password.util.js'),
  ])
  loaded = { ...appMod, ...prismaMod, ...ridMod, ...tcMod, ...pwMod }
})

describe('WorkHub 阶段 04 · 认证、授权与多租户隔离', () => {
  it('迁移 SQL 文本包含 RLS 开关、租户策略和写入条件', () => {
    const sql = readFileSync(
      'examples/workhub-04/prisma/migrations/20260101000000_init_auth_rls/migration.sql',
      'utf8',
    )
    expect(sql).toContain('ALTER TABLE "tickets" ENABLE ROW LEVEL SECURITY;')
    expect(sql).toContain('ALTER TABLE "tickets" FORCE ROW LEVEL SECURITY;')
    expect(sql).toContain('CREATE POLICY "tickets_tenant_isolation" ON "tickets"')
    expect(sql).toContain("SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid")
    expect(sql).toContain('WITH CHECK')
  })

  it('scrypt 密码哈希每次加盐唯一，且能准确校验对错密码', async () => {
    const h1 = await loaded.hashPassword('Workhub123!')
    const h2 = await loaded.hashPassword('Workhub123!')
    expect(h1).not.toBe(h2)
    expect(await loaded.verifyPassword('Workhub123!', h1)).toBe(true)
    expect(await loaded.verifyPassword('WrongPass!', h1)).toBe(false)
  })

  it('会话替身按用户撤销时覆盖该用户的所有设备，保留另一账号的会话', async () => {
    const { refreshSession } = createFakeAuthPrisma()
    const openSession = (userId: string) =>
      refreshSession.create({
        data: { userId, familyId: randomUUID(), tokenHash: randomUUID(), expiresAt: new Date() },
      })
    const first = await openSession('lin')
    const second = await openSession('lin')
    const other = await openSession('bo')
    const now = new Date()
    const result = await refreshSession.updateMany({
      where: { userId: 'lin', revokedAt: null },
      data: { revokedAt: now },
    })
    expect(result.count).toBe(2)
    expect(first.revokedAt).toEqual(now)
    expect(second.revokedAt).toEqual(now)
    expect(other.revokedAt).toBeNull()
  })

  it('用 Prisma 替身验证注册登录、刷新轮换与工单接口的租户和角色边界', async () => {
    const fakePrisma = createFakeAuthPrisma()
    // 请求串行执行。每次只核对刚才这次请求，守卫拒绝时不应进入工单事务。
    const expectTenantCalls = (...tenantIds: string[]) => {
      expect(fakePrisma.rlsLog.splice(0)).toEqual(tenantIds)
    }
    const acmeId = randomUUID()
    const novaId = randomUUID()
    fakePrisma.tenants.push(
      { id: acmeId, name: 'Acme 科技', slug: 'acme' },
      { id: novaId, name: 'Nova 设计', slug: 'nova' },
    )

    const moduleRef = await Test.createTestingModule({
      imports: [
        loaded.AppModule.register({
          env: {
            NODE_ENV: 'test',
            JWT_SECRET: randomUUID(),
            DATABASE_URL: 'postgresql://localhost/workhub_test',
          },
        }) as never,
      ],
    })
      .overrideProvider(loaded.PrismaService)
      .useValue(fakePrisma)
      .compile()

    const app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), {
      logger: ['error', 'warn'],
    })
    app.use(loaded.requestIdMiddleware)
    app.use(loaded.tenantContextMiddleware)
    app.useGlobalPipes(new StandardSchemaValidationPipe())
    await app.init()
    await app.getHttpAdapter().getInstance().ready()

    try {
      // 1. @Public() 健康检查免登录；受保护接口无 Token 必报 401
      expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200)
      expect((await app.inject({ method: 'GET', url: '/api/tickets' })).statusCode).toBe(401)
      expectTenantCalls()

      // 2. 注册两位用户（验证响应不含 passwordHash）
      const regLin = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: { name: 'Lin', email: 'lin@workhub.local', password: 'Password123!' },
      })
      expect(regLin.statusCode).toBe(201)
      const lin = regLin.json<{ id: string; passwordHash?: string }>()
      expect(lin.passwordHash).toBeUndefined()

      const regBo = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: { name: 'Bo', email: 'bo@workhub.local', password: 'Password123!' },
      })
      const bo = regBo.json<{ id: string }>()

      // Lin 在 Acme 为 owner，在 Nova 为普通 member；Bo 只在 Nova 为 owner
      fakePrisma.memberships.push(
        { id: randomUUID(), tenantId: acmeId, userId: lin.id, role: 'owner' },
        { id: randomUUID(), tenantId: novaId, userId: lin.id, role: 'member' },
        { id: randomUUID(), tenantId: novaId, userId: bo.id, role: 'owner' },
      )

      // 3. 登录 + Refresh Token 轮换 + 重放攻击吊销整个家族
      const loginLin = (
        await app.inject({
          method: 'POST',
          url: '/api/auth/login',
          payload: { email: 'lin@workhub.local', password: 'Password123!' },
        })
      ).json<{ accessToken: string; refreshToken: string }>()

      const rotated = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        payload: { refreshToken: loginLin.refreshToken },
      })
      expect(rotated.statusCode).toBe(200)
      const newTokens = rotated.json<{ accessToken: string; refreshToken: string }>()
      expect(newTokens.refreshToken).not.toBe(loginLin.refreshToken)

      // 重放旧 refreshToken -> 401 且连带吊销整个家族的 newTokens.refreshToken！
      const replay = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        payload: { refreshToken: loginLin.refreshToken },
      })
      expect(replay.statusCode).toBe(401)
      const afterReplay = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        payload: { refreshToken: newTokens.refreshToken },
      })
      expect(afterReplay.statusCode).toBe(401)

      // 重新登录拿 Bo 的 Token
      const loginBo = (
        await app.inject({
          method: 'POST',
          url: '/api/auth/login',
          payload: { email: 'bo@workhub.local', password: 'Password123!' },
        })
      ).json<{ accessToken: string }>()

      // 4. @SkipTenant() 接口：查自己加入了哪些公司
      const myTenants = await app.inject({
        method: 'GET',
        url: '/api/auth/me/tenants',
        headers: { authorization: `Bearer ${newTokens.accessToken}` },
      })
      expect(myTenants.statusCode).toBe(200)
      expect(myTenants.json()).toHaveLength(2)
      expectTenantCalls()

      // 5. Bo 没有 Acme 的成员资格，TenantGuard 拒绝进入。
      const forgedTenant = await app.inject({
        method: 'GET',
        url: '/api/tickets',
        headers: {
          authorization: `Bearer ${loginBo.accessToken}`,
          'x-tenant-id': acmeId,
        },
      })
      expect(forgedTenant.statusCode).toBe(403)
      expectTenantCalls()

      // 6. Lin 在 Acme 创建工单，Bo 在 Nova 创建工单
      const acmeTicket = (
        await app.inject({
          method: 'POST',
          url: '/api/tickets',
          headers: {
            authorization: `Bearer ${newTokens.accessToken}`,
            'x-tenant-id': acmeId,
          },
          payload: { title: 'Acme 内部服务器报警' },
        })
      ).json<{ id: string; tenantId: string }>()
      expect(acmeTicket.tenantId).toBe(acmeId)
      expectTenantCalls(acmeId)

      const novaTicket = (
        await app.inject({
          method: 'POST',
          url: '/api/tickets',
          headers: {
            authorization: `Bearer ${loginBo.accessToken}`,
            'x-tenant-id': novaId,
          },
          payload: { title: 'Nova 设计稿审核' },
        })
      ).json<{ id: string; tenantId: string }>()

      expect(novaTicket.tenantId).toBe(novaId)
      expectTenantCalls(novaId)

      // 7. Lin 切换到 Nova 后，Acme 的工单不在列表中，详情返回 404。
      const novaList = (
        await app.inject({
          method: 'GET',
          url: '/api/tickets',
          headers: {
            authorization: `Bearer ${newTokens.accessToken}`,
            'x-tenant-id': novaId,
          },
        })
      ).json<{ items: { id: string }[]; pagination: { total: number } }>()
      expect(novaList.pagination.total).toBe(1)
      expect(novaList.items.map((t) => t.id)).toEqual([novaTicket.id])
      expectTenantCalls(novaId)

      const crossDetail = await app.inject({
        method: 'GET',
        url: `/api/tickets/${acmeTicket.id}`,
        headers: {
          authorization: `Bearer ${newTokens.accessToken}`,
          'x-tenant-id': novaId,
        },
      })
      expect(crossDetail.statusCode).toBe(404)
      expectTenantCalls(novaId)

      // 8. 角色随租户切换 + 资源归属（ABAC）：
      // Lin 在 Nova 是 member：不能修改 Bo 创建的工单(403)，也不能删除工单(403)
      const memberEditOthers = await app.inject({
        method: 'PATCH',
        url: `/api/tickets/${novaTicket.id}`,
        headers: {
          authorization: `Bearer ${newTokens.accessToken}`,
          'x-tenant-id': novaId,
        },
        payload: { title: '试图篡改' },
      })
      expect(memberEditOthers.statusCode).toBe(403)
      expectTenantCalls(novaId)

      const memberDelete = await app.inject({
        method: 'DELETE',
        url: `/api/tickets/${novaTicket.id}`,
        headers: {
          authorization: `Bearer ${newTokens.accessToken}`,
          'x-tenant-id': novaId,
        },
      })
      expect(memberDelete.statusCode).toBe(403)
      expectTenantCalls()

      // 同一位普通成员可以修改自己在 Nova 提交的工单。
      const linInNova = { authorization: `Bearer ${newTokens.accessToken}`, 'x-tenant-id': novaId }
      const created = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        headers: linInNova,
        payload: { title: 'Lin 的投影仪报修单' },
      })
      expect(created.statusCode).toBe(201)
      expect(created.json()).toMatchObject({ createdById: lin.id, tenantId: novaId })
      expectTenantCalls(novaId)
      const editOwn = await app.inject({
        method: 'PATCH',
        url: `/api/tickets/${created.json<{ id: string }>().id}`,
        headers: linInNova,
        payload: { description: '需要转接线' },
      })
      expect(editOwn.statusCode).toBe(200)
      expect(editOwn.json()).toMatchObject({ description: '需要转接线' })
      expectTenantCalls(novaId)

      const ownPath = '/api/tickets/' + created.json<{ id: string }>().id
      const mixed = await app.inject({
        method: 'PATCH',
        url: ownPath,
        headers: linInNova,
        payload: { title: '改了半份？', priority: 'high' },
      })
      expect(mixed.statusCode).toBe(403)
      expectTenantCalls(novaId)
      const kept = await app.inject({ method: 'GET', url: ownPath, headers: linInNova })
      expect(kept.json()).toMatchObject({ title: 'Lin 的投影仪报修单', priority: 'medium' })
      expectTenantCalls(novaId)
      const second = await app.inject({
        method: 'GET',
        url: '/api/tickets?page=2&pageSize=1',
        headers: linInNova,
      })
      expect(second.json()).toMatchObject({
        items: [{ id: novaTicket.id }],
        pagination: { page: 2, total: 2 },
      })
      expectTenantCalls(novaId)
      const stats = await app.inject({
        method: 'GET',
        url: '/api/tickets/stats',
        headers: linInNova,
      })
      expect(stats.json()).toMatchObject({ total: 2, byStatus: { open: 2, closed: 0 } })
      expectTenantCalls(novaId)

      // 切回 Acme 后，领取人来自当前登录账号。
      const claim = await app.inject({
        method: 'POST',
        url: `/api/tickets/${acmeTicket.id}/claim`,
        headers: { authorization: `Bearer ${newTokens.accessToken}`, 'x-tenant-id': acmeId },
      })
      expect(claim.statusCode).toBe(200)
      expect(claim.json()).toMatchObject({ assigneeId: lin.id, status: 'in_progress' })
      expectTenantCalls(acmeId)

      const acmeHeaders = {
        authorization: `Bearer ${newTokens.accessToken}`,
        'x-tenant-id': acmeId,
      }
      const patch = (payload: Record<string, string>) =>
        app.inject({
          method: 'PATCH',
          url: '/api/tickets/' + acmeTicket.id,
          headers: acmeHeaders,
          payload,
        })
      expect((await patch({ status: 'open' })).statusCode).toBe(400)
      expectTenantCalls()
      expect((await patch({ status: 'closed' })).statusCode).toBe(200)
      expectTenantCalls(acmeId)
      expect((await patch({ title: '不能再改' })).statusCode).toBe(409)
      expectTenantCalls(acmeId)
      // Lin 在 Acme 是 owner，可以删除自己公司的工单。
      const ownerDelete = await app.inject({
        method: 'DELETE',
        url: `/api/tickets/${acmeTicket.id}`,
        headers: {
          authorization: `Bearer ${newTokens.accessToken}`,
          'x-tenant-id': acmeId,
        },
      })
      expect(ownerDelete.statusCode).toBe(204)
      expectTenantCalls(acmeId)
    } finally {
      await app.close()
    }
  })
})
