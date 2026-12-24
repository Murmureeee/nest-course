import { StringDecoder } from 'node:string_decoder'

const text = 'A界🚲'
const bytes = Buffer.from(text)
const chunks = [bytes.subarray(0, 2), bytes.subarray(2)]
const broken = chunks.map((chunk) => chunk.toString()).join('')
const decoder = new StringDecoder('utf8')
const complete = chunks.map((chunk) => decoder.write(chunk)).join('') + decoder.end()
const strict = new TextDecoder('utf-8', { fatal: true })
strict.decode(bytes.subarray(0, -1), { stream: true })
let truncated = false
try {
  strict.decode()
} catch (error) {
  if (!(error instanceof TypeError)) throw error
  truncated = true
}
console.log(
  JSON.stringify({ units: text.length, bytes: bytes.length, broken, complete, truncated }),
)
