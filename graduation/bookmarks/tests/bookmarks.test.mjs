import { randomUUID } from 'node:crypto'

import { expect, it } from 'vitest'
import { z } from 'zod'

import { createApp } from '../dist/app.js'

it('保存、清洗标题，再按服务生成的 ID 读回', async () => {
  const app = await createApp()
  try {
    await app.init()
    const created = await app.inject({
      method: 'POST',
      url: '/bookmarks',
      payload: { title: ' Nest ', url: 'https://nestjs.com/', id: 'ignored' },
    })
    expect(created.statusCode).toBe(201)
    const { id } = z.object({ id: z.uuid() }).parse(created.json())
    const found = await app.inject('/bookmarks/' + id)
    expect(found.statusCode).toBe(200)
    expect(found.json()).toEqual({ id, title: 'Nest', url: 'https://nestjs.com/' })
  } finally {
    await app.close()
  }
})

it('拒绝空标题和非 HTTP 地址', async () => {
  const app = await createApp()
  try {
    await app.init()
    for (const payload of [
      { title: '   ', url: 'https://nestjs.com/' },
      { title: '邮箱', url: 'mailto:demo@example.com' },
    ]) {
      const response = await app.inject({ method: 'POST', url: '/bookmarks', payload })
      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({
        status: 400,
        requestId: response.headers['x-request-id'],
      })
    }
  } finally {
    await app.close()
  }
})

it('格式不对是 400，合法但没有保存的编号是 404', async () => {
  const app = await createApp()
  try {
    await app.init()
    const invalid = await app.inject('/bookmarks/bad-id')
    expect(invalid.statusCode).toBe(400)
    const missing = await app.inject('/bookmarks/' + randomUUID())
    expect(missing.statusCode).toBe(404)
    for (const response of [invalid, missing]) {
      const requestId = response.headers['x-request-id']
      expect(requestId).toBeTruthy()
      expect(response.json()).toMatchObject({ status: response.statusCode, requestId })
    }
  } finally {
    await app.close()
  }
})
