import { createServer } from 'node:http'

import { withServer } from '../../examples/http/listen.ts'

let version = 1
const server = createServer((req, res) => {
  const tag = `"v${version}"`
  res.setHeader('ETag', tag)
  res.setHeader('Cache-Control', 'private, no-cache')
  // 只演示 GET 的单个强标签，客户端和服务端都由本实验控制。
  if (req.headers['if-none-match'] === tag) {
    res.writeHead(304).end()
    return
  }
  res.end(version === 1 ? '待领取' : '处理中')
})

await withServer(server, async (url) => {
  let etag = ''
  let cached = ''
  async function refresh() {
    const check = etag && !process.argv.includes('--plain')
    const response = await fetch(url + '/tickets/42', {
      headers: check ? { 'If-None-Match': etag } : {},
    })
    const body = await response.text()
    if (response.status === 200) {
      etag = response.headers.get('etag') ?? ''
      cached = body
    } else if (response.status === 304 && process.argv.includes('--overwrite')) {
      // 故意把 304 的空正文写回本地，观察第二次显示。
      cached = body
    }
    console.log(response.status, etag, '正文字节', Buffer.byteLength(body), '显示', cached)
  }
  await refresh()
  await refresh()
  version++
  await refresh()
})
