import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import type { NestFastifyApplication } from '@nestjs/platform-fastify'
import { beforeAll, describe, expect, it } from 'vitest'

type CreateApp = () => Promise<NestFastifyApplication>

let createApp: CreateApp

async function withApp(run: (app: NestFastifyApplication) => Promise<void>) {
  const app = await createApp()
  await app.init()
  await app.getHttpAdapter().getInstance().ready()
  try {
    await run(app)
  } finally {
    await app.close()
  }
}

beforeAll(async () => {
  execFileSync(
    process.execPath,
    ['node_modules/typescript/bin/tsc', '-p', 'examples/workhub-01/tsconfig.json'],
    { stdio: 'inherit' },
  )
  const mod = (await import(pathToFileURL(resolve('examples/workhub-01/dist/app.js')).href)) as {
    createApp: CreateApp
  }
  createApp = mod.createApp
})

describe('WorkHub 阶段 01 · NestJS 核心上手', () => {
  it('健康检查、列表分页与静态路由 /stats 优先于 /:id', async () => {
    await withApp(async (app) => {
      const health = await app.inject({ method: 'GET', url: '/health' })
      expect(health.statusCode).toBe(200)
      expect(health.json()).toEqual({ status: 'ok', service: 'workhub' })

      const stats = await app.inject({ method: 'GET', url: '/api/tickets/stats' })
      expect(stats.statusCode).toBe(200)
      expect(stats.json()).toEqual({
        total: 2,
        byStatus: { open: 1, in_progress: 1, resolved: 0, closed: 0 },
      })

      const page1 = await app.inject({ method: 'GET', url: '/api/tickets?page=1&pageSize=1' })
      expect(page1.statusCode).toBe(200)
      expect(page1.json()).toMatchObject({
        pagination: { page: 1, pageSize: 1, total: 2, totalPages: 2 },
      })

      const openOnly = await app.inject({ method: 'GET', url: '/api/tickets?status=open' })
      expect(openOnly.statusCode).toBe(200)
      expect(openOnly.json<{ items: { id: string }[] }>().items).toHaveLength(1)
    })
  })

  it('完成工单完整 CRUD：创建、详情、更新、领取与删除', async () => {
    await withApp(async (app) => {
      const created = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        payload: { title: '  打印机缺纸  ', priority: 'low', ignoredExtra: true },
      })
      expect(created.statusCode).toBe(201)
      const ticket = created.json<{
        id: string
        title: string
        status: string
        ignoredExtra?: unknown
      }>()
      expect(ticket).toMatchObject({ id: '3', title: '打印机缺纸', status: 'open' })
      expect(ticket.ignoredExtra).toBeUndefined()

      const updated = await app.inject({
        method: 'PATCH',
        url: '/api/tickets/3',
        payload: { priority: 'high' },
      })
      expect(updated.statusCode).toBe(200)
      expect(updated.json()).toMatchObject({ id: '3', priority: 'high' })

      const claimed = await app.inject({
        method: 'POST',
        url: '/api/tickets/3/claim',
        payload: { assigneeId: '1' },
      })
      expect(claimed.statusCode).toBe(200)
      expect(claimed.json()).toMatchObject({ id: '3', status: 'in_progress', assigneeId: '1' })

      const claimAgain = await app.inject({
        method: 'POST',
        url: '/api/tickets/3/claim',
        payload: { assigneeId: '2' },
      })
      expect(claimAgain.statusCode).toBe(409)

      const removed = await app.inject({ method: 'DELETE', url: '/api/tickets/3' })
      expect(removed.statusCode).toBe(204)

      const missing = await app.inject({ method: 'GET', url: '/api/tickets/3' })
      expect(missing.statusCode).toBe(404)
    })
  })

  it('跨模块校验处理人，并拦截脏数据和重复邮箱', async () => {
    await withApp(async (app) => {
      const invalidTicket = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        payload: { title: '   ' },
      })
      expect(invalidTicket.statusCode).toBe(400)

      const unknownAssignee = await app.inject({
        method: 'POST',
        url: '/api/tickets',
        payload: { title: '新工单', assigneeId: '999' },
      })
      expect(unknownAssignee.statusCode).toBe(400)

      const newUser = await app.inject({
        method: 'POST',
        url: '/api/users',
        payload: { name: ' Ada ', email: 'ADA@workhub.local' },
      })
      expect(newUser.statusCode).toBe(201)
      expect(newUser.json()).toMatchObject({
        id: '3',
        name: 'Ada',
        email: 'ada@workhub.local',
        role: 'member',
      })

      const duplicate = await app.inject({
        method: 'POST',
        url: '/api/users',
        payload: { name: 'Ada 2', email: 'ada@workhub.local' },
      })
      expect(duplicate.statusCode).toBe(409)
    })
  })
})
