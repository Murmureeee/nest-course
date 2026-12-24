import { get } from 'node:http'

import { withServer } from '../http/listen.ts'
import { createUserServer } from '../http/server.ts'

const ids = ['1', '99', '2', '98']
async function measure(origin: string, width: number) {
  let active = 0,
    peak = 0
  async function query(id: string) {
    peak = Math.max(++active, peak)
    try {
      return await new Promise<number>((resolve, reject) => {
        get(origin + '/api/v1/users/' + id, (res) => {
          res.once('error', reject)
          res.once('end', () => resolve(res.statusCode ?? 0))
          res.resume()
        }).once('error', reject)
      })
    } finally {
      active--
    }
  }
  const statuses: number[] = []
  for (let i = 0; i < ids.length; i += width) {
    const batch = ids.slice(i, i + width)
    statuses.push(...(await Promise.all(batch.map(query))))
  }
  return { peak, statuses }
}
await withServer(createUserServer(), async (origin) => {
  console.log(JSON.stringify({ all: await measure(origin, 4), batches: await measure(origin, 2) }))
})
