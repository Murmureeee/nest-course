import 'reflect-metadata'
import { Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'

import { track, type Entry } from './access.js'
import { BooksModule } from './books.js'
import { Clock } from './clock.js'
import { Problems } from './errors.js'
import { Health } from './health.js'
import { Contract } from './openapi.js'
import { validation } from './validation.js'

@Module({ imports: [BooksModule], controllers: [Health, Contract] })
class Root {}
export async function createApp(write: (entry: Entry) => void = console.log) {
  const app = await NestFactory.create<NestFastifyApplication>(
    Root,
    new FastifyAdapter({ bodyLimit: 16384 }),
    { logger: false, abortOnError: false },
  )
  app.use(track(write))
  app.useGlobalPipes(validation)
  app.useGlobalInterceptors(new Clock())
  app.useGlobalFilters(new Problems())
  return app
}
if (import.meta.main) {
  const app = await createApp()
  await app.listen(3104, '127.0.0.1')
  console.log(await app.getUrl())
}
