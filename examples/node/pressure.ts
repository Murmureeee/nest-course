import { once } from 'node:events'
import { Writable } from 'node:stream'
import { finished } from 'node:stream/promises'

async function measure(respectPressure: boolean) {
  let bytes = 0,
    peak = 0,
    waits = 0
  const sink = new Writable({
    highWaterMark: 2048,
    write(chunk: Buffer, _encoding, done) {
      setTimeout(() => {
        bytes += chunk.length
        done()
      }, 2)
    },
  })
  for (let i = 0; i < 8; i++) {
    const ready = sink.write(Buffer.alloc(1024))
    peak = Math.max(peak, sink.writableLength)
    if (!ready && respectPressure) {
      waits++
      await once(sink, 'drain')
    }
  }
  sink.end()
  await finished(sink, { cleanup: true })
  return { peak, bytes, waits }
}
console.log(JSON.stringify({ ignored: await measure(false), paced: await measure(true) }))
