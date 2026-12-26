import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'

import { expect, it } from 'vitest'

if (existsSync('.env')) loadEnvFile('.env')
const { createApp } = await import('../dist/app.js')

it('健康检查、输入清理和错误编号', async () => {
  const app = await createApp()
  try {
    await app.init()
    const health = await app.inject('/health')
    expect(health.statusCode).toBe(200)
    const ok = await app.inject({
      method: 'POST',
      url: '/echo',
      payload: { text: ' hello ', extra: true },
    })
    expect(ok.statusCode).toBe(201)
    expect(ok.json()).toEqual({ text: 'hello' })
    const bad = await app.inject({ method: 'POST', url: '/echo', payload: { text: ' ' } })
    expect(bad.statusCode).toBe(400)
    expect(bad.json()).toMatchObject({ status: 400, requestId: bad.headers['x-request-id'] })
  } finally {
    await app.close()
  }
})
