import assert from 'node:assert/strict'

import { createApp } from './app.js'
import { Shelf, Storage } from './books.js'

const app = await createApp(() => {})
try {
  await app.init()
  const added = await app.inject({
    method: 'POST',
    url: '/api/v1/books',
    headers: { 'x-demo-role': 'editor' },
    payload: { title: 'Ink' },
  })
  assert.equal(added.statusCode, 201)
  assert.equal(added.headers.location, '/api/v1/books/2')
  const again = await app.inject(added.headers.location)
  assert.equal(again.statusCode, 200)
  assert.deepEqual(JSON.parse(again.body), { id: 2, title: 'Ink' })
  const stored = app.select(Storage).get(Shelf, { strict: true }).find(2)
  console.log('控制器', added.statusCode, again.statusCode, again.body, '库存', stored?.title)
  assert.equal(stored?.title, 'Ink', '同一个应用的 Storage 也应读到刚写入的书')
} finally {
  await app.close()
}
