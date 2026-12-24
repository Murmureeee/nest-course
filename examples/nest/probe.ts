import assert from 'node:assert/strict'

import { Ajv2020 } from 'ajv/dist/2020.js'
import { z } from 'zod'

import type { Entry } from './access.js'
import { createApp } from './app.js'
import { Shelf } from './books.js'
import { listenApp } from './loopback.js'

const prefix = '/api/v1/books'
const good = '{"title":"  Ink  ","owner":"private-input"}'
const cases: [string, number, string?, string?, string?, string?][] = [
  ['/api/v1/health', 200],
  ['/api/v1/health?verbose=1', 200],
  ['/missing', 404],
  [prefix + '/1?case=upper', 200],
  [prefix + '/0', 400],
  [prefix + '/99', 404],
  [prefix, 201, good, 'editor', 'middleware guard start controller value end'],
  [prefix + '/2', 200],
  [prefix, 409, good, 'editor'],
  [prefix, 422, '{}', 'editor', 'middleware guard start invalid error end filter'],
  [prefix, 403, '{}', 'reader', 'middleware guard filter'],
  [prefix, 401, '{}'],
  [prefix, 400, '{', 'editor', 'middleware filter'],
  [prefix, 415, '{}', 'editor', 'middleware guard filter', 'text/plain'],
  [prefix, 413, '"' + 'x'.repeat(17000) + '"', 'editor'],
  [prefix + '/3', 500],
]
const shape = z.record(z.string(), z.unknown())
const schema = z.object({
  headers: shape,
  content: z.record(z.string(), z.object({ schema: shape })),
})
const paths = z.record(
  z.string(),
  z.record(z.string(), z.object({ responses: z.record(z.string(), schema) })),
)
for (const transport of ['inject', 'tcp']) {
  const events: Entry[] = []
  const open = () => createApp((event) => events.push(event))
  const app = transport === 'tcp' ? await listenApp(open) : await open()
  try {
    if (transport === 'inject') await app.init()
    const origin = transport === 'tcp' ? await app.getUrl() : ''
    async function request(
      url: string,
      payload?: string,
      role?: string,
      media = 'application/json',
    ) {
      const headers = {
        ...(payload ? { 'content-type': media } : {}),
        ...(role ? { 'x-demo-role': role } : {}),
      }
      const method = payload ? 'POST' : 'GET'
      if (origin) {
        const res = await fetch(origin + url, {
          method,
          headers,
          ...(payload ? { body: payload } : {}),
        })
        return { status: res.status, headers: res.headers, body: await res.text() }
      }
      const res = await app.inject({ url, method, headers, ...(payload ? { payload } : {}) })
      const fields = new Headers()
      for (const [k, v] of Object.entries(res.headers)) fields.set(k, String(v))
      return { status: res.statusCode, headers: fields, body: res.body }
    }
    const doc = z
      .object({ openapi: z.literal('3.1.1'), paths })
      .parse(JSON.parse((await request('/openapi.json')).body))
    const ajv = new Ajv2020()
    const seen = new Set<string>()
    for (const [url, status, payload, role, trace, media] of cases) {
      if (status === 500) app.get(Shelf).add('', 'private-input') // 模拟损坏的旧数据
      const res = await request(url, payload, role, media)
      const id = res.headers.get('x-request-id')
      assert.ok(id && !seen.has(id))
      seen.add(id)
      const steps = events.filter((e) => e.id === id)
      const route = steps.map((e) => e.step).join(' ')
      console.log(transport, url, res.status, id, route)
      assert.equal(res.status, status)
      if (trace) assert.equal(route, trace)
      if (steps.some((e) => e.step === 'start'))
        assert.ok(steps.some((e) => e.step === 'end' && (e.ms ?? -1) >= 0))
      const body = shape.parse(JSON.parse(res.body))
      assert.doesNotMatch(res.body, /owner|private-input|internal-only|ZodError|stack/)
      if (status >= 400) {
        assert.equal(body['requestId'], id)
        assert.equal(body['status'], status)
        assert.equal(
          body['type'],
          'https://example.org/problems/' + String(body['code']).toLowerCase().replaceAll('_', '-'),
        )
        assert.match(res.headers.get('content-type') ?? '', /^application\/problem\+json/)
      }
      if (url === '/missing') continue
      const path = url.includes('health') ? '/api/v1/health' : payload ? prefix : prefix + '/{id}'
      const contract = doc.paths[path]?.[payload ? 'post' : 'get']?.responses[status]
      assert.ok(contract)
      for (const name of Object.keys(contract.headers)) assert.ok(res.headers.get(name))
      const type = res.headers.get('content-type')?.split(';')[0] ?? ''
      const expected = contract.content[type]?.schema
      assert.ok(expected)
      assert.ok(ajv.validate(expected, body), ajv.errorsText())
      if (status === 201) assert.equal(res.headers.get('location'), prefix + '/2')
      if (status === 201 || url === prefix + '/2')
        assert.deepEqual({ ...body }, { id: 2, title: 'Ink' })
      if (url.includes('upper')) assert.deepEqual({ ...body }, { id: 1, title: 'NODE' })
      if (status === 422)
        assert.deepEqual(body['errors'], [
          { field: 'title', code: 'INVALID_TITLE', message: '请检查书名和表单' },
        ])
      if (status === 500) assert.equal(body['code'], 'INTERNAL_SERVER_ERROR')
    }
    assert.doesNotMatch(JSON.stringify(events), /private-input|internal-only/)
    console.log(transport, 'OpenAPI OK', seen.size)
  } finally {
    await app.close()
  }
}
