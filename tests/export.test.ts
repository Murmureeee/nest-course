import { spawnSync } from 'node:child_process'

import { expect, it } from 'vitest'

import { withServer } from '../examples/http/listen.ts'
import { createExportServer } from '../examples/node/export.ts'

it('两种实现向同一限速客户端交付完全相同的用户 CSV，记录独立进程的内存和首块', () => {
  const result = spawnSync(process.execPath, ['labs/node/export.ts', '4', '16'], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
  })
  expect(result.status, result.stderr).toBe(0)
  const data = JSON.parse(result.stdout) as {
    cancel: { complete: boolean; sourceClosed: boolean; bytes: number; readBytes: number }
    runs: {
      mode: string
      pid: number
      bytes: number
      firstMs: number
      totalMs: number
      baseRSS: number
      peakRSS: number
      drains: number
      complete: boolean
    }[]
  }
  expect(data.cancel).toMatchObject({ complete: false, sourceClosed: true })
  expect(data.cancel.bytes).toBeGreaterThan(0)
  expect(data.cancel.readBytes).toBeLessThan(4 * 1024 * 1024)
  expect(data.runs.map((run) => run.mode)).toEqual(['readFile', 'pipeline'])
  expect(new Set(data.runs.map((run) => run.pid)).size).toBe(2)
  for (const run of data.runs) {
    expect(run.complete).toBe(true)
    expect(run.bytes).toBe(4 * 1024 * 1024)
    expect(run.firstMs).toBeGreaterThan(0)
    expect(run.totalMs).toBeGreaterThanOrEqual(240)
    expect(run.totalMs).toBeGreaterThan(run.firstMs)
    expect(run.baseRSS).toBeGreaterThan(0)
    expect(run.peakRSS).toBeGreaterThanOrEqual(run.baseRSS)
  }
  expect(data.runs[1]?.drains).toBeGreaterThan(0)
}, 20000)
it('用户导出在打开失败前仍可返回可追踪的错误，不泄露路径', async () => {
  const path = '/api/v1/users/export'
  for (const mode of ['readFile', 'pipeline'] as const) {
    const server = createExportServer('private-sample/missing.csv', mode, () => {})
    await withServer(server, async (base) => {
      const requestIds = new Set<string | null>()
      for (const [url, method, status, code] of [
        ['/missing', 'GET', 404, 'RESOURCE_NOT_FOUND'],
        [path, 'POST', 405, 'METHOD_NOT_ALLOWED'],
        [path, 'GET', 500, 'INTERNAL_SERVER_ERROR'],
      ] as const) {
        const res = await fetch(base + url, { method, signal: AbortSignal.timeout(3000) })
        expect(res.status).toBe(status)
        if (status === 405) expect(res.headers.get('allow')).toBe('GET')
        expect(res.headers.get('content-type')).toContain('application/problem+json')
        const requestId = res.headers.get('x-request-id')
        expect(requestId).toBeTruthy()
        requestIds.add(requestId)
        const body = await res.text()
        expect(body).not.toContain('private-sample')
        const problem: unknown = JSON.parse(body)
        expect(problem).toMatchObject({ status, code, requestId })
        expect(problem).toHaveProperty('title', expect.stringMatching(/\S/))
        expect(problem).toHaveProperty('type', expect.stringMatching(/^[a-z][a-z0-9+.-]*:\S+$/i))
      }
      expect(requestIds.size).toBe(3)
    })
  }
})
