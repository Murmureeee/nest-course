import { createServer } from 'node:http'
import type { Readable } from 'node:stream'

// open 每次提供一个新源。limit 是独立考核的同时下载上限。
export function createArchiveServer(_open: () => Readable, _limit = 2) {
  return createServer((_req, res) => {
    res.writeHead(501, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ status: 501, task: '从 02-download 开始' }))
  })
}
