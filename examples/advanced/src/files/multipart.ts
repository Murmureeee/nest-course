import assert from 'node:assert/strict'

import { startUpload } from './upload.js'

const app = await startUpload(0)
try {
  const url = (await app.getUrl()) + '/api/upload'
  function post(size: number, name = 'file', repeat = false) {
    const body = new FormData()
    body.append(name, new Blob(['a'.repeat(size)]), 'paper.txt')
    if (repeat) body.append(name, new Blob(['again']), 'again.txt')
    return fetch(url, { method: 'POST', body, signal: AbortSignal.timeout(5000) })
  }

  const ok = await post(1024)
  assert.equal(ok.status, 201)
  assert.deepEqual(await ok.json(), { name: 'paper.txt', bytes: 1024 })
  const bad = await post(5, 'image')
  const large = await post(1025)
  const two = await post(8, 'file', true)
  const empty = await post(0)
  const text = new FormData()
  text.append('file', 'paper.txt')
  assert.equal((await fetch(url, { method: 'POST', body: text })).status, 400)
  text.append('one', '1')
  text.append('two', '2')
  assert.equal((await fetch(url, { method: 'POST', body: text })).status, 413)
  const plain = await fetch(url, { method: 'POST', body: 'paper.txt' })
  assert.equal(plain.status, 415)
  const codes = [ok.status, bad.status, large.status, two.status, empty.status]
  console.log('刚好 1 KiB、字段名写错、多 1 字节、传两个、空文件', codes)
  assert.deepEqual(codes, [201, 400, 413, 413, 400])
} finally {
  await app.close()
}
