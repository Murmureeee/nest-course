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
  createdAt: Date
  updatedAt: Date
}

interface FakeTenant {
  id: string
  name: string
  slug: string
  createdAt: Date
  updatedAt: Date
}

interface FakeMembership {
  id: string
  tenantId: string
  userId: string
  role: 'owner' | 'admin' | 'agent' | 'member'
  createdAt: Date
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

function prismaError(code: string): Error & { code: string } {
  return Object.assign(new Error(`Prisma error ${code}`), { code })
}

function createFakePrisma() {
  const users: FakeUser[] = []
  const tenants: FakeTenant[] = []
  const memberships: FakeMembership[] = []
  const tickets: FakeTicket[] = []
  let tick = 1000

  const nextTime = () => new Date(Date.UTC(2026, 0, 10, 9, 0, 0, tick++))

  const hydrateTicket = (t: FakeTicket) => {
    const createdBy = users.find((u) => u.id === t.createdById)!
    const assignee = t.assigneeId ? (users.find((u) => u.id === t.assigneeId) ?? null) : null
    return {
      id: t.id,
      tenantId: t.tenantId,
      title: t.title,
      description: t.description,
      priority: t.priority,
      status: t.status,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
      createdById: t.createdById,
      assigneeId: t.assigneeId,
      createdBy: { id: createdBy.id, name: createdBy.name },
      assignee: assignee ? { id: assignee.id, name: assignee.name } : null,
    }
  }

  const client = {
    $disconnect: async () => {},
    $transaction: async (input: unknown): Promise<unknown> => {
      if (typeof input === 'function') {
        return (input as (tx: typeof client) => Promise<unknown>)(client)
      }
      if (Array.isArray(input)) {
        return Promise.all(input)
      }
      throw new Error('Unsupported transaction input')
    },
    user: {
      findMany: async () =>
        users.map((u) => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt })),
      findUnique: async ({ where }: { where: { id: string } }) => {
        const u = users.find((row) => row.id === where.id)
        if (!u) return null
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          createdAt: u.createdAt,
          memberships: memberships
            .filter((m) => m.userId === u.id)
            .map((m) => {
              const tenant = tenants.find((t) => t.id === m.tenantId)!
              return {
                role: m.role,
                tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
              }
            }),
        }
      },
      create: async ({ data }: { data: { name: string; email: string } }) => {
        if (users.some((u) => u.email === data.email)) throw prismaError('P2002')
        const now = nextTime()
        const u: FakeUser = {
          id: randomUUID(),
          name: data.name,
          email: data.email,
          createdAt: now,
          updatedAt: now,
        }
        users.push(u)
        return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt }
      },
    },
    tenant: {
      findMany: async () =>
        tenants.map((t) => ({
          id: t.id,
          name: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          _count: {
            memberships: memberships.filter((m) => m.tenantId === t.id).length,
            tickets: tickets.filter((tk) => tk.tenantId === t.id).length,
          },
        })),
      findUnique: async ({ where }: { where: { id: string } }) =>
        tenants.find((t) => t.id === where.id) ?? null,
      create: async ({
        data,
      }: {
        data: {
          name: string
          slug: string
          memberships?: { create: { userId: string; role: FakeMembership['role'] } }
        }
      }) => {
        if (tenants.some((t) => t.slug === data.slug)) throw prismaError('P2002')
        const now = nextTime()
        const t: FakeTenant = {
          id: randomUUID(),
          name: data.name,
          slug: data.slug,
          createdAt: now,
          updatedAt: now,
        }
        tenants.push(t)
        const createdMemberships: { id: string; userId: string; role: FakeMembership['role'] }[] =
          []
        if (data.memberships?.create) {
          const m: FakeMembership = {
            id: randomUUID(),
            tenantId: t.id,
            userId: data.memberships.create.userId,
            role: data.memberships.create.role,
            createdAt: now,
          }
          memberships.push(m)
          createdMemberships.push({ id: m.id, userId: m.userId, role: m.role })
        }
        return {
          id: t.id,
          name: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          memberships: createdMemberships,
        }
      },
    },
    membership: {
      findMany: async ({ where }: { where: { tenantId: string } }) =>
        memberships
          .filter((m) => m.tenantId === where.tenantId)
          .map((m) => {
            const u = users.find((row) => row.id === m.userId)!
            return {
              id: m.id,
              role: m.role,
              createdAt: m.createdAt,
              user: { id: u.id, name: u.name, email: u.email },
            }
          }),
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
      create: async ({
        data,
      }: {
        data: { tenantId: string; userId: string; role: FakeMembership['role'] }
      }) => {
        if (
          !tenants.some((t) => t.id === data.tenantId) ||
          !users.some((u) => u.id === data.userId)
        ) {
          throw prismaError('P2003')
        }
        if (memberships.some((m) => m.tenantId === data.tenantId && m.userId === data.userId)) {
          throw prismaError('P2002')
        }
        const m: FakeMembership = { id: randomUUID(), ...data, createdAt: nextTime() }
        memberships.push(m)
        const u = users.find((row) => row.id === data.userId)!
        return {
          id: m.id,
          tenantId: m.tenantId,
          role: m.role,
          user: { id: u.id, name: u.name, email: u.email },
        }
      },
    },
    ticket: {
      count: async ({ where }: { where: { tenantId: string; status?: FakeTicket['status'] } }) =>
        tickets.filter(
          (t) => t.tenantId === where.tenantId && (!where.status || t.status === where.status),
        ).length,
      findMany: async ({
        where,
        skip = 0,
        take,
        cursor,
      }: {
        where: { tenantId: string; status?: FakeTicket['status'] }
        skip?: number
        take: number
        cursor?: { id: string }
      }) => {
        const sorted = tickets
          .filter(
            (t) => t.tenantId === where.tenantId && (!where.status || t.status === where.status),
          )
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
        let start = 0
        if (cursor) {
          const idx = sorted.findIndex((t) => t.id === cursor.id)
          start = idx === -1 ? sorted.length : idx
        }
        return sorted.slice(start + skip, start + skip + take).map(hydrateTicket)
      },
      findFirst: async ({ where }: { where: { id: string; tenantId: string } }) => {
        const found = tickets.find((t) => t.id === where.id && t.tenantId === where.tenantId)
        return found ? hydrateTicket(found) : null
      },
      findUniqueOrThrow: async ({ where }: { where: { id: string; tenantId: string } }) => {
        const found = tickets.find((t) => t.id === where.id && t.tenantId === where.tenantId)
        if (!found) throw prismaError('P2025')
        return hydrateTicket(found)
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
          assigneeId: string | null
        }
      }) => {
        const now = nextTime()
        const t: FakeTicket = { id: randomUUID(), ...data, createdAt: now, updatedAt: now }
        tickets.push(t)
        return hydrateTicket(t)
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; tenantId: string; status: 'open' | { not: 'closed' } }
        data: Partial<
          Pick<FakeTicket, 'status' | 'assigneeId' | 'title' | 'description' | 'priority'>
        >
      }) => {
        const matches = tickets.filter(
          (t) =>
            t.id === where.id &&
            t.tenantId === where.tenantId &&
            (typeof where.status === 'string'
              ? t.status === where.status
              : t.status !== where.status.not),
        )
        for (const t of matches) Object.assign(t, data, { updatedAt: nextTime() })
        return { count: matches.length }
      },
      groupBy: async ({ where }: { where: { tenantId: string } }) => {
        const counts = new Map<FakeTicket['status'], number>()
        for (const t of tickets) {
          if (t.tenantId === where.tenantId) counts.set(t.status, (counts.get(t.status) ?? 0) + 1)
        }
        return Array.from(counts, ([status, count]) => ({ status, _count: { _all: count } }))
      },
      deleteMany: async ({ where }: { where: { id: string; tenantId: string } }) => {
        const idx = tickets.findIndex((t) => t.id === where.id && t.tenantId === where.tenantId)
        if (idx === -1) return { count: 0 }
        tickets.splice(idx, 1)
        return { count: 1 }
      },
    },
  }

  return client
}

interface Workhub03Modules {
  TICKET_NOTIFIER: symbol
  AppModule: {
    register: (options?: {
      env?: Record<string, string | undefined>
      logger?: () => void
    }) => unknown
  }
  PrismaService: new (...args: never[]) => unknown
  requestIdMiddleware: (req: unknown, res: unknown, next: () => void) => void
}

let loaded: Workhub03Modules

beforeAll(async () => {
  execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'generate'], {
    cwd: resolve('examples/workhub-03'),
    stdio: 'inherit',
  })
  execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '-p', 'examples/workhub-03/tsconfig.json'],
    { stdio: 'inherit' },
  )
  const load = <T>(file: string) =>
    import(pathToFileURL(resolve('examples/workhub-03/dist', file)).href) as Promise<T>
  const [appMod, prismaMod, mwMod, notifier] = await Promise.all([
    load<Pick<Workhub03Modules, 'AppModule'>>('app.module.js'),
    load<Pick<Workhub03Modules, 'PrismaService'>>('prisma/prisma.service.js'),
    load<Pick<Workhub03Modules, 'requestIdMiddleware'>>('common/request-id.middleware.js'),
    load<Pick<Workhub03Modules, 'TICKET_NOTIFIER'>>('tickets/ticket-notifier.js'),
  ])
  loaded = { ...appMod, ...prismaMod, ...mwMod, ...notifier }
})

describe('WorkHub 阶段 03 · PostgreSQL 多租户建模与 Prisma 实战', () => {
  it('初始迁移 SQL 包含四张核心表、复合唯一键与多租户联合索引', () => {
    const sql = readFileSync(
      'examples/workhub-03/prisma/migrations/20260101000000_init_multitenant/migration.sql',
      'utf8',
    )
    expect(sql).toContain('CREATE TABLE "tenants"')
    expect(sql).toContain('CREATE TABLE "users"')
    expect(sql).toContain('CREATE TABLE "memberships"')
    expect(sql).toContain('CREATE TABLE "tickets"')
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "memberships_tenant_id_user_id_key" ON "memberships"("tenant_id", "user_id")',
    )
    expect(sql).toContain(
      'CREATE INDEX "tickets_tenant_id_status_created_at_id_idx" ON "tickets"("tenant_id", "status", "created_at" DESC, "id" DESC)',
    )
  })

  it('用 Prisma 替身检查角色、公司范围、分页、领取状态与通知', async () => {
    const fakePrisma = createFakePrisma()
    const moduleRef = await Test.createTestingModule({
      imports: [
        loaded.AppModule.register({
          logger: () => {},
          env: { NODE_ENV: 'test', DATABASE_URL: 'postgresql://localhost/workhub_test' },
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
    app.useGlobalPipes(new StandardSchemaValidationPipe())
    await app.init()
    await app.getHttpAdapter().getInstance().ready()

    try {
      // 1. 创建三位全局用户 + 邮箱去重 409
      const lin = (
        await app.inject({
          method: 'POST',
          url: '/api/users',
          headers: { 'x-role': 'admin' },
          payload: { name: 'Lin', email: 'lin@workhub.local' },
        })
      ).json<{ id: string }>()
      const mei = (
        await app.inject({
          method: 'POST',
          url: '/api/users',
          headers: { 'x-role': 'admin' },
          payload: { name: 'Mei', email: 'mei@workhub.local' },
        })
      ).json<{ id: string }>()
      const bo = (
        await app.inject({
          method: 'POST',
          url: '/api/users',
          headers: { 'x-role': 'admin' },
          payload: { name: 'Bo', email: 'bo@workhub.local' },
        })
      ).json<{ id: string }>()

      const dupEmail = await app.inject({
        method: 'POST',
        url: '/api/users',
        headers: { 'x-role': 'admin' },
        payload: { name: 'Dup', email: 'LIN@workhub.local' },
      })
      expect(dupEmail.statusCode).toBe(409)

      // 2. 创建两家公司（Acme、Nova），嵌套创建 owner 成员关系
      const acme = (
        await app.inject({
          method: 'POST',
          url: '/api/tenants',
          headers: { 'x-role': 'admin' },
          payload: { name: 'Acme 科技', slug: 'acme', ownerUserId: lin.id },
        })
      ).json<{ id: string }>()
      const nova = (
        await app.inject({
          method: 'POST',
          url: '/api/tenants',
          headers: { 'x-role': 'admin' },
          payload: { name: 'Nova 设计', slug: 'nova', ownerUserId: bo.id },
        })
      ).json<{ id: string }>()

      // 3. 把 Mei 加入 Acme，重复加入返回 409
      expect(
        (
          await app.inject({
            method: 'POST',
            url: `/api/tenants/${acme.id}/members`,
            headers: { 'x-role': 'admin' },
            payload: { userId: mei.id, role: 'agent' },
          })
        ).statusCode,
      ).toBe(201)
      expect(
        (
          await app.inject({
            method: 'POST',
            url: `/api/tenants/${acme.id}/members`,
            headers: { 'x-role': 'admin' },
            payload: { userId: mei.id, role: 'agent' },
          })
        ).statusCode,
      ).toBe(409)

      // 4. 跨租户防护：Bo 不是 Acme 成员，不能被指派处理 Acme 的工单（400）
      const crossAssign = await app.inject({
        method: 'POST',
        url: `/api/tenants/${acme.id}/tickets`,
        headers: { 'x-role': 'member', 'x-actor-id': lin.id },
        payload: { title: '跨公司测试', createdById: lin.id, assigneeId: bo.id },
      })
      expect(crossAssign.statusCode).toBe(400)

      // 5. 在 Acme 下连续创建 3 张工单，验证 Offset 与游标分页
      const createdIds: string[] = []
      for (const title of ['工单 1', '工单 2', '工单 3']) {
        const res = await app.inject({
          method: 'POST',
          url: `/api/tenants/${acme.id}/tickets`,
          headers: { 'x-role': 'member', 'x-actor-id': lin.id },
          payload: { title, createdById: bo.id },
        })
        expect(res.statusCode).toBe(201)
        expect(res.json()).toMatchObject({ createdById: lin.id })
        createdIds.push(res.json<{ id: string }>().id)
      }

      // 跨租户读取 Acme 的工单 -> Nova 视角下返回 404
      const crossRead = await app.inject({
        method: 'GET',
        url: `/api/tenants/${nova.id}/tickets/${createdIds[0]}`,
      })
      expect(crossRead.statusCode).toBe(404)
      const update = await app.inject({
        method: 'PATCH',
        headers: { 'x-role': 'agent' },
        url: `/api/tenants/${acme.id}/tickets/${createdIds[0]}`,
        payload: { title: '已修改' },
      })
      expect(update.statusCode).toBe(200)
      expect(update.json()).toMatchObject({ tenantId: acme.id, title: '已修改' })

      // Offset 分页
      const offsetPage = (
        await app.inject({
          method: 'GET',
          url: `/api/tenants/${acme.id}/tickets?page=1&pageSize=2`,
        })
      ).json<{ items: { id: string }[]; pagination: { total: number; totalPages: number } }>()
      expect(offsetPage.items).toHaveLength(2)
      expect(offsetPage.pagination).toMatchObject({ total: 3, totalPages: 2 })

      // 游标分页：第 1 页取 2 条 + nextCursor，第 2 页用 cursor 取剩余 1 条
      const cursorPage1 = (
        await app.inject({
          method: 'GET',
          url: `/api/tenants/${acme.id}/tickets/cursor?limit=2`,
        })
      ).json<{ items: { id: string }[]; nextCursor: string | null; hasMore: boolean }>()
      expect(cursorPage1.items).toHaveLength(2)
      expect(cursorPage1.hasMore).toBe(true)
      expect(cursorPage1.nextCursor).toBeTruthy()

      const cursorPage2 = (
        await app.inject({
          method: 'GET',
          url: `/api/tenants/${acme.id}/tickets/cursor?limit=2&cursor=${cursorPage1.nextCursor}`,
        })
      ).json<{ items: { id: string }[]; nextCursor: string | null; hasMore: boolean }>()
      expect(cursorPage2.items).toHaveLength(1)
      expect(cursorPage2.hasMore).toBe(false)
      expect(cursorPage2.nextCursor).toBeNull()

      // 6. 并发领取防重：Lin 和 Mei 同时领取同一张 open 工单，只允许一人 200，另一人 409！
      const [claimA, claimB] = await Promise.all([
        app.inject({
          method: 'POST',
          url: `/api/tenants/${acme.id}/tickets/${createdIds[0]}/claim`,
          headers: { 'x-role': 'agent', 'x-actor-id': lin.id },
          payload: { assigneeId: lin.id },
        }),
        app.inject({
          method: 'POST',
          url: `/api/tenants/${acme.id}/tickets/${createdIds[0]}/claim`,
          headers: { 'x-role': 'agent', 'x-actor-id': mei.id },
          payload: { assigneeId: mei.id },
        }),
      ])
      expect([claimA.statusCode, claimB.statusCode].sort((a, b) => a - b)).toEqual([200, 409])
      const winnerId = claimA.statusCode === 200 ? lin.id : mei.id
      const detailUrl = `/api/tenants/${acme.id}/tickets/${createdIds[0]}`
      for (const assigneeId of [lin.id, mei.id]) {
        const retry = await app.inject({
          method: 'POST',
          url: `${detailUrl}/claim`,
          headers: { 'x-role': 'agent', 'x-actor-id': assigneeId },
          payload: { assigneeId },
        })
        expect(retry.statusCode).toBe(409)
      }
      const detail = await app.inject({ method: 'GET', url: detailUrl })
      expect(detail.json()).toMatchObject({ status: 'in_progress', assignee: { id: winnerId } })
      const inbox = app.get<{ events: { type: string; ticketId: string; actorId: string }[] }>(
        loaded.TICKET_NOTIFIER,
      )
      expect(inbox.events.filter((e) => e.type === 'claimed')).toEqual([
        { type: 'claimed', ticketId: createdIds[0], actorId: winnerId },
      ])
      expect(inbox.events.filter((e) => e.type === 'created')).toHaveLength(3)
      const stats = await app.inject({
        method: 'GET',
        url: `/api/tenants/${acme.id}/tickets/stats`,
      })
      expect(stats.json()).toEqual({
        total: 3,
        byStatus: { open: 2, in_progress: 1, resolved: 0, closed: 0 },
      })
      const other = await app.inject({
        method: 'GET',
        url: `/api/tenants/${nova.id}/tickets/stats`,
      })
      expect(other.json()).toMatchObject({ total: 0 })
      const patch = (payload: object) =>
        app.inject({ method: 'PATCH', url: detailUrl, headers: { 'x-role': 'agent' }, payload })
      expect((await patch({ status: 'open' })).statusCode).toBe(400)
      expect((await patch({ status: 'closed' })).statusCode).toBe(200)
      expect((await patch({ title: '拒绝改名' })).statusCode).toBe(409)
      expect((await app.inject({ method: 'GET', url: detailUrl })).json()).toMatchObject({
        title: '已修改',
      })
    } finally {
      await app.close()
    }
  })
})
