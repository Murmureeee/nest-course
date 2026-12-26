import { createServer } from 'node:http'

let calls = 0
const server = createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/notify') {
    res.writeHead(404).end()
    return
  }
  let data = ''
  req.setEncoding('utf8')
  req.on('data', (chunk) => {
    data += chunk
  })
  req.on('end', () => {
    const delay = ++calls === 1 ? 1500 : 0
    console.log({ calls, data, delay })
    setTimeout(() => res.writeHead(204).end(), delay)
  })
})
server.listen(3100, '127.0.0.1', () => console.log('接收端已就绪，第一条故意慢 1.5 秒'))
