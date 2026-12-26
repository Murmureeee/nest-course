import 'reflect-metadata'
import { StandardSchemaValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'

import { AppModule, type AppModuleOptions } from './app.module.js'
import { mountDocs } from './common/claim-api.js'
import { recordRequests } from './common/log.js'
import { requestIdMiddleware } from './common/request-id.middleware.js'
import { tenantContextMiddleware } from './common/tenant-context.js'
import { AppConfigService } from './config/config.service.js'

export async function createApp(options: AppModuleOptions = {}): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.register(options),
    new FastifyAdapter(),
    { logger: ['error', 'warn'] },
  )

  const origin = app.get(AppConfigService).get('BROWSER_ORIGIN')
  app.enableCors({
    origin: [origin],
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Id', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  })

  app.use(requestIdMiddleware)
  app.use(tenantContextMiddleware)
  app.useGlobalPipes(new StandardSchemaValidationPipe())

  recordRequests(app.getHttpAdapter().getInstance())
  mountDocs(app)
  return app
}
