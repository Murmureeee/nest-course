import 'reflect-metadata'
import assert from 'node:assert/strict'

import { NestFactory } from '@nestjs/core'

import { Dispatch, NoticeModule } from './channels.js'
import { AnotherLocal, Local, Print } from './handlers.js'

const handlers = process.argv.includes('--duplicate')
  ? [Print, Local, AnotherLocal]
  : [Print, Local]
const enabled = process.argv.includes('--print-only') ? ['print'] : ['print', 'local']
if (process.argv.includes('--missing')) enabled.push('backup')

try {
  const app = await NestFactory.createApplicationContext(NoticeModule.register(handlers, enabled), {
    logger: false,
    abortOnError: false,
  })
  try {
    await app.get(Dispatch).send({ tenantId: 'acme', ticketId: 'T-42', userId: 'lin' })
    const received = app.get(Local).received
    console.log('local 收到', received.length, '条')
    assert.equal(received.length, enabled.includes('local') ? 1 : 0)
  } finally {
    await app.close()
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
