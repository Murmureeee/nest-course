import { Readable } from 'node:stream'

import { createArchiveServer } from './starter/archive.ts'
const server = createArchiveServer(() => Readable.from(['date,total\n', '2026-01-01,42\n']))
server.listen(3103, '127.0.0.1', () => console.log('http://127.0.0.1:3103/api/v1/archives/daily'))
