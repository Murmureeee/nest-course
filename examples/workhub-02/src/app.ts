import 'reflect-metadata'
import { StandardSchemaValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'

import { AppModule, type AppModuleOptions } from './app.module.js'
import { requestIdMiddleware } from './common/request-id.middleware.js'

export async function createApp(options: AppModuleOptions = {}): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.register(options),
    new FastifyAdapter(),
    { logger: ['error', 'warn'] },
  )

  app.use(requestIdMiddleware)
  app.useGlobalPipes(new StandardSchemaValidationPipe())

  return app
}
