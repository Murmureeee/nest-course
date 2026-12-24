import { randomUUID } from 'node:crypto'
import type { ReadStream } from 'node:fs'
import { open, readFile } from 'node:fs/promises'
import { createServer, type ServerResponse } from 'node:http'
import { finished, pipeline } from 'node:stream/promises'

import { problem } from '../http/users.ts'

export type Mode = 'readFile' | 'pipeline'
export interface Stats {
  pid: number
  baseRSS: number
  peakRSS: number
  drains: number
  complete: boolean
  sourceClosed?: boolean
  readBytes?: number
}
function fail(res: ServerResponse, status: number, code: string, id: string) {
  const result = problem(status, code, '无法提供此下载', id)
  res
    .writeHead(status, { 'content-type': 'application/problem+json' })
    .end(JSON.stringify(result.body))
}

// #region download
async function download(res: ServerResponse, file: string, mode: Mode, id: string) {
  const baseRSS = process.memoryUsage.rss()
  let peakRSS = baseRSS,
    drains = 0
  function sample() {
    peakRSS = Math.max(peakRSS, process.memoryUsage.rss())
  }
  const clock = setInterval(sample, 5)
  res.on('drain', () => {
    drains++
    sample()
  })
  let complete = false
  let source: ReadStream | undefined
  try {
    res.setHeader('content-type', 'text/csv; charset=utf-8')
    if (mode === 'readFile') {
      const data = await readFile(file)
      sample()
      res.end(data)
      await finished(res, { cleanup: true })
    } else {
      const handle = await open(file, 'r')
      source = handle.createReadStream({ highWaterMark: 64 * 1024 })
      const closed = new Promise<void>((resolve) => source?.once('close', resolve))
      try {
        await pipeline(source, res)
      } finally {
        source.destroy()
        await closed
      }
    }
    complete = true
  } catch {
    if (!res.headersSent && !res.destroyed) fail(res, 500, 'INTERNAL_SERVER_ERROR', id)
    else res.destroy()
  } finally {
    clearInterval(clock)
    sample()
  }
  return {
    pid: process.pid,
    baseRSS,
    peakRSS,
    drains,
    complete,
    ...(source ? { sourceClosed: source.closed, readBytes: source.bytesRead } : {}),
  }
}

// #endregion download

// 输入文件由实验准备，URL 不参与拼接文件名。
export function createExportServer(file: string, mode: Mode, report: (stats: Stats) => void) {
  return createServer({ highWaterMark: 32 * 1024 }, (req, res) => {
    const id = randomUUID()
    res.setHeader('x-request-id', id)
    res.setHeader('cache-control', 'no-store')
    req.resume()
    if (req.url !== '/api/v1/users/export') return fail(res, 404, 'RESOURCE_NOT_FOUND', id)
    if (req.method !== 'GET') {
      res.setHeader('allow', 'GET')
      return fail(res, 405, 'METHOD_NOT_ALLOWED', id)
    }
    download(res, file, mode, id)
      .then(report)
      .catch(() => {
        console.error('导出测量异常', id)
        res.destroy()
      })
  })
}
