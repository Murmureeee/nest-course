import 'reflect-metadata'
import { randomUUID } from 'node:crypto'

import { Body, Controller, Get, Module, Post } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'
import { LogController } from 'fastify'
import { z } from 'zod'

import { BookmarksController } from './bookmarks.controller.js'
import { configure, features } from './features.js'
import { ProblemFilter, recordRequests } from './http.js'

const Echo = z.object({ text: z.string().trim().min(1).max(120) })

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok' }
  }

  @Post('echo')
  echo(@Body({ schema: Echo }) body: z.output<typeof Echo>) {
    return body
  }
}

@Module({ imports: features, controllers: [AppController, BookmarksController] })
class AppModule {}

export async function createApp() {
  const adapter = new FastifyAdapter({
    logger: true,
    logController: new LogController({
      disableRequestLogging: true,
      requestIdLogLabel: 'requestId',
    }),
    genReqId: () => randomUUID(),
  })
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    logger: ['error', 'warn'],
  })
  recordRequests(adapter.getInstance())
  app.useGlobalFilters(new ProblemFilter())
  configure(app)
  return app
}
