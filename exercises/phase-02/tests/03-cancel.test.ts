import { PassThrough, Readable } from 'node:stream'
import { text } from 'node:stream/consumers'
import { setTimeout as wait } from 'node:timers/promises'

import { expect, it } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createArchiveServer } from '../starter/archive.ts'
import { send } from './http.ts'

it('暂停读取不能耗尽 64 MiB 源，主动断开后关闭源并继续服务', async () => {
  const block = Buffer.alloc(64 * 1024, 65)
  let produced = 0
  const source = new Readable({
    read() {
      if (produced === 1024) this.push(null)
      else {
        produced++
        this.push(block)
      }
    },
  })
  let again = false
  try {
    await withServer(
      createArchiveServer(() => (again ? Readable.from(['ok']) : source)),
      async (base) => {
        const res = await send(base)
        expect(res.statusCode).toBe(200)
        res.pause()
        await wait(150)
        expect(produced).toBeGreaterThan(0)
        expect(produced).toBeLessThan(1024)
        res.destroy()
        await expect.poll(() => source.closed, { timeout: 2000 }).toBe(true)
        again = true
        expect(await text(await send(base))).toBe('ok')
      },
    )
  } finally {
    source.destroy()
  }
})
it('发送途中源损坏，客户端识别传输不完整，没有追加错误正文', async () => {
  const source = new PassThrough()
  source.write('date,total\n')
  try {
    await withServer(
      createArchiveServer(() => source),
      async (base) => {
        const res = await send(base)
        expect(res.statusCode).toBe(200)
        let received = ''
        res.setEncoding('utf8')
        const outcome = new Promise<string>((resolve) => {
          res.on('data', (chunk: string) => {
            received += chunk
            if (received.length >= 'date,total\n'.length && !source.destroyed)
              source.destroy(new Error('private-sample'))
          })
          res.once('end', () => resolve('end'))
          res.once('error', () => resolve('interrupted'))
        })
        expect(await outcome).toBe('interrupted')
        expect(res.complete).toBe(false)
        expect(received).toBe('date,total\n')
      },
    )
  } finally {
    source.destroy()
  }
})
