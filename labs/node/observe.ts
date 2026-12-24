import { createReadStream, type ReadStream } from 'node:fs'

import type { Stats } from '../../examples/node/export.ts'
import { createArchiveServer } from '../../exercises/phase-02/starter/archive.ts'

// 只提供测试文件和采样器。路由、发送、背压及取消全部由练习服务负责。
export function observeArchive(file: string, report: (stats: Stats) => void) {
  let source: ReadStream | undefined
  const server = createArchiveServer(() => {
    source = createReadStream(file, { highWaterMark: 64 * 1024 })
    return source
  })
  server.prependListener('request', (_req, res) => {
    const baseRSS = process.memoryUsage.rss()
    let peakRSS = baseRSS,
      drains = 0
    function sample() {
      peakRSS = Math.max(peakRSS, process.memoryUsage.rss())
    }
    const clock = setInterval(sample, 5)
    res.on('drain', () => {
      drains++
      sample()
    })
    res.once('close', () => {
      clearInterval(clock)
      sample()
      const complete = res.writableFinished
      function finish() {
        report({
          pid: process.pid,
          baseRSS,
          peakRSS,
          drains,
          complete,
          sourceClosed: source?.closed ?? false,
          readBytes: source?.bytesRead ?? 0,
        })
      }
      if (!source || source.closed) return finish()
      const timeout = setTimeout(() => {
        throw new Error('断开两秒后文件源依然没有关闭')
      }, 2000)
      source.once('close', () => {
        clearTimeout(timeout)
        finish()
      })
    })
  })
  return server
}
