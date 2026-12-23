import assert from 'node:assert/strict'

import { withServer } from '../../examples/http/listen.ts'
import { createUserServer } from '../../examples/http/server.ts'

const requests: [string, number, string?][] = [
  ['/api/v1/users/1', 200],
  ['/api/v1/users/99', 404],
  ['/api/v1/users?page=0', 400],
  ['/api/v1/users', 400, '{'],
  ['/api/v1/users', 422, '{}'],
  ['/api/v1/users', 201, '{"name":"Ada","email":"ada@example.org"}'],
  ['/api/v1/users', 409, '{"name":"Ada","email":"ada@example.org"}'],
  ['/api/v1/users/3', 200],
]
await withServer(createUserServer(), async (origin) => {
  for (const [path, expected, body] of requests) {
    const method = body ? 'POST' : 'GET'
    const response = await fetch(
      origin + path,
      body ? { method, body, headers: { 'content-type': 'application/json' } } : {},
    )
    console.log(method, path, response.status, response.headers.get('x-request-id'))
    console.log(await response.text())
    assert.equal(response.status, expected)
  }
})
