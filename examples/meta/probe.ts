import 'reflect-metadata'
import assert from 'node:assert/strict'

import { Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'

import { LOG, Log } from './log.js'
import { Contract, Explicit, Value } from './readers.js'
import { Typed } from './typed.js'

for (const reader of [Value, Typed, Contract, Explicit]) {
  const params: unknown = Reflect.getMetadata('design:paramtypes', reader)
  console.log(reader.name, params)
  @Module({ providers: [Log, { provide: LOG, useExisting: Log }, reader] })
  class Root {}
  const app = await NestFactory.createApplicationContext(Root, {
    logger: false,
    abortOnError: false,
  }).catch((error: unknown) => {
    if (!(error instanceof Error)) throw error
    console.log(error.name, error.message.split('\n')[0])
    assert.match(error.message, /dependencies/)
    return null
  })
  if (app) {
    try {
      const instance = app.get<Explicit>(reader)
      console.log(instance.log.write())
      assert.equal(instance.log, app.get(Log))
    } finally {
      await app.close()
    }
  }
  if (!process.argv.includes('--experiment')) {
    assert.equal(Boolean(app), reader === Value || reader === Explicit)
  }
}
