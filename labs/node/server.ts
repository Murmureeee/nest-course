import { createExportServer, type Stats } from '../../examples/node/export.ts'

const [file, mode] = process.argv.slice(2)
if (!process.send || !file || (mode !== 'pipeline' && mode !== 'readFile' && mode !== 'archive'))
  throw new Error('从 pnpm lab:node 启动')
function report(stats: Stats) {
  process.send?.(stats)
  server.close(() => {
    if (process.connected) process.disconnect()
  })
}
const server =
  mode === 'archive'
    ? (await import('./observe.ts')).observeArchive(file, report)
    : createExportServer(file, mode, report)
server.listen(0, '127.0.0.1', () => {
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('需要回环地址')
  process.send?.(address.port)
})
process.on('disconnect', () => {
  server.close()
  server.closeAllConnections()
})
