import { PassThrough, Readable } from 'node:stream'
import { text } from 'node:stream/consumers'

import { expect, it } from 'vitest'

import { withServer } from '../../../examples/http/listen.ts'
import { createArchiveServer } from '../starter/archive.ts'
import { checkProblem, send } from './http.ts'

async function busy(base: string) {
  const res = await send(base)
  await checkProblem(res, 503, 'SERVICE_UNAVAILABLE')
  expect(res.headers['retry-after']).toBe('1')
}
function pending() {
  const source = new PassThrough()
  source.write('begin')
  return source
}
it('名额为二，第三人收到可追踪的 503 且没有打开新源，正常完成后可补位', async () => {
  const one = pending(),
    two = pending()
  const files: Readable[] = [one, two, Readable.from(['third'])]
  try {
    await withServer(
      createArchiveServer(() => files.shift()!, 2),
      async (base) => {
        const a = await send(base)
        expect(a.statusCode).toBe(200)
        const b = await send(base)
        expect(b.statusCode).toBe(200)
        await busy(base)
        expect(files).toHaveLength(1)
        one.end('end')
        expect(await text(a)).toBe('beginend')
        expect(await text(await send(base))).toBe('third')
        two.end()
        expect(await text(b)).toBe('begin')
      },
    )
  } finally {
    one.destroy()
    two.destroy()
  }
})
it('名额为一，中断释放后下一个请求可以开始，不能多归还一个名额', async () => {
  const one = pending(),
    two = pending()
  let next = one
  try {
    await withServer(
      createArchiveServer(() => next, 1),
      async (base) => {
        const a = await send(base)
        expect(a.statusCode).toBe(200)
        await busy(base)
        a.destroy()
        await expect.poll(() => one.closed, { timeout: 2000 }).toBe(true)
        next = two
        const b = await send(base)
        expect(b.statusCode).toBe(200)
        await busy(base)
        two.end()
        expect(await text(b)).toBe('begin')
      },
    )
  } finally {
    one.destroy()
    two.destroy()
  }
})
it('打开源抛错后名额不丢失，下一次仍能下载', async () => {
  let fail = true
  await withServer(
    createArchiveServer(() => {
      if (fail) throw new Error('private-sample')
      return Readable.from(['recovered'])
    }, 1),
    async (base) => {
      await checkProblem(await send(base), 500, 'INTERNAL_SERVER_ERROR')
      fail = false
      const next = await send(base)
      expect(next.statusCode).toBe(200)
      expect(await text(next)).toBe('recovered')
    },
  )
})
