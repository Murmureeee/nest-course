import { PassThrough, Readable } from 'node:stream'
import { text } from 'node:stream/consumers'

import { expect, it } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createArchiveServer } from '../starter/archive.ts'
import { checkProblem, daily, send } from './http.ts'

it('源尚未结束就收到首块，跨块的中文日报逐字节保留', async () => {
  const source = new PassThrough()
  const csv = Buffer.from('日报,42\n')
  source.write(csv.subarray(0, 2))
  try {
    await withServer(
      createArchiveServer(() => source),
      async (base) => {
        const res = await send(base)
        expect(res.statusCode).toBe(200)
        expect(res.headers['content-type']).toContain('text/csv')
        expect(res.headers['x-request-id']).toBeTruthy()
        // TCP 可能重新分段，按前缀字节数放行，不假定一次 write 对应一个 data。
        const received: Buffer[] = []
        let size = 0
        for await (const part of res) {
          if (!Buffer.isBuffer(part)) throw new Error('需要字节')
          received.push(part)
          size += part.length
          if (size >= 2 && !source.writableEnded) {
            expect(Buffer.concat(received)).toEqual(csv.subarray(0, 2))
            source.end(csv.subarray(2))
          }
        }
        expect(Buffer.concat(received)).toEqual(csv)
      },
    )
  } finally {
    source.destroy()
  }
})
it('只开放固定路径与 GET，拒绝请求时不触碰归档', async () => {
  let opened = false
  await withServer(
    createArchiveServer(() => {
      opened = true
      return Readable.from(['private-sample'])
    }),
    async (base) => {
      const ids = new Set<unknown>()
      for (const path of [
        '/missing',
        daily + '?file=private-sample',
        daily + '/../private-sample',
        daily + '%2f..%2fprivate-sample',
      ]) {
        ids.add(await checkProblem(await send(base, path), 404, 'RESOURCE_NOT_FOUND'))
      }
      const bad = await send(base, daily, 'POST')
      ids.add(await checkProblem(bad, 405, 'METHOD_NOT_ALLOWED'))
      expect(bad.headers.allow).toBe('GET')
      expect(ids.size).toBe(5)
      expect(opened).toBe(false)
    },
  )
})
it('打开失败的 500 隐去路径，同一实例可再次提供数据', async () => {
  let fail = true
  await withServer(
    createArchiveServer(() => {
      if (fail) throw new Error('private-sample')
      return Readable.from(['ok'])
    }),
    async (base) => {
      await checkProblem(await send(base), 500, 'INTERNAL_SERVER_ERROR')
      fail = false
      expect(await text(await send(base))).toBe('ok')
    },
  )
})
