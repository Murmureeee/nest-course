import { get } from 'node:http'

import { withServer } from '../http/listen.ts'
import { createUserServer } from '../http/server.ts'

const events: string[] = []
const server = createUserServer()
server.prependListener('request', () => events.push('handler'))
await withServer(server, async (origin) => {
  const result = await new Promise<{ status: number | undefined; body: string }>(
    (resolve, reject) => {
      events.push('call')
      const request = get(origin + '/api/v1/health', (res) => {
        events.push('headers')
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (text: string) => {
          body += text
        })
        res.once('error', reject)
        res.once('end', () => {
          events.push('end')
          resolve({ status: res.statusCode, body })
        })
      })
      request.once('error', reject)
      events.push('returned')
    },
  )
  const body: unknown = JSON.parse(result.body)
  console.log(JSON.stringify({ events, status: result.status, body }))
})
