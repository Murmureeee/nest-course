import { expect } from 'vitest'
import { z } from 'zod'

import { listenApp } from '../../../examples/nest/loopback.ts'
import { target, type Event } from '../starter/target.ts'

export const users = '/api/v1/users'
export const lin = { id: '1', name: 'Lin', email: 'lin@example.org' }
export const data = {
  id: 'fake',
  name: ' Ada ',
  email: ' ADA@example.org ',
  admin: true,
  actor: 'private-input',
  password: 'private-input',
}
export const body = JSON.stringify(data)
export const created = { id: '3', name: 'Ada', email: 'ada@example.org' }
export const object = z.record(z.string(), z.unknown())
export async function live(run: (request: Request, events: Event[]) => Promise<void>) {
  const factory = await target()
  const events: Event[] = []
  const app = await listenApp(() => factory((entry) => events.push(entry)))
  try {
    const origin = await app.getUrl()
    const request: Request = async (path, payload, role = 'admin', media = 'application/json') => {
      const headers = {
        ...(role ? { 'x-demo-role': role } : {}),
        ...(payload !== undefined ? { 'content-type': media } : {}),
      }
      const res = await fetch(origin + path, {
        headers,
        ...(payload !== undefined ? { method: 'POST', body: payload } : {}),
      })
      const text = await res.text()
      expect(text).not.toMatch(/private-input|password|passwordHash|stack/)
      return {
        status: res.status,
        headers: res.headers,
        id: res.headers.get('x-request-id'),
        body: object.parse(JSON.parse(text)),
      }
    }
    await run(request, events)
    expect(JSON.stringify(events)).not.toContain('private-input')
  } finally {
    await app.close()
  }
}
interface Response {
  status: number
  headers: Headers
  id: string | null
  body: Record<string, unknown>
}
type Request = (path: string, payload?: string, role?: string, media?: string) => Promise<Response>
export function problem(res: Response, status: number, code: string) {
  expect(res.status).toBe(status)
  expect(res.headers.get('content-type')?.split(';')[0]).toBe('application/problem+json')
  expect(res.id).toBeTruthy()
  expect(res.body).toMatchObject({
    status,
    code,
    requestId: res.id,
    type: 'https://example.org/problems/' + code.toLowerCase().replaceAll('_', '-'),
  })
  expect(res.body).toHaveProperty('title', expect.stringMatching(/\S/))
}
