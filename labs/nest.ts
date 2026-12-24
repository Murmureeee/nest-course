import assert from 'node:assert/strict'

import { createHello } from '../examples/http/hello.ts'
import { withServer } from '../examples/http/listen.ts'
import { createUserServer } from '../examples/http/server.ts'
import { compile, run } from './compile.ts'

for (const [name, server] of [
  ['hello', createHello()],
  ['users', createUserServer()],
] as const) {
  await withServer(server, async (origin) => {
    const states = []
    for (const path of ['/api/v1/health', '/api/v1/health?verbose=1', '/missing']) {
      const res = await fetch(origin + path)
      states.push(res.status)
      await res.text()
    }
    console.log(name, states)
    assert.deepEqual(states, [200, name === 'hello' ? 404 : 200, 404])
  })
}
compile('examples/nest')
run(['examples/nest/dist/probe.js'])
run(['examples/nest/dist/share.js'])
