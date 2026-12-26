import 'reflect-metadata'
import { randomUUID } from 'node:crypto'

import {
  Module,
  type ModuleMetadata,
  type Provider,
  StandardSchemaValidationPipe,
  type Type,
} from '@nestjs/common'
import { APP_FILTER, APP_GUARD, NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'

import { JwtAuthGuard } from '../../workhub-05/dist/auth/jwt-auth.guard.js'
import { RolesGuard } from '../../workhub-05/dist/auth/roles.guard.js'
import { TenantGuard } from '../../workhub-05/dist/auth/tenant.guard.js'
import { TokenService } from '../../workhub-05/dist/auth/token.service.js'
import { RequestContextModule } from '../../workhub-05/dist/common/context.module.js'
import { HttpExceptionFilter } from '../../workhub-05/dist/common/http-exception.filter.js'
import { requestIdMiddleware } from '../../workhub-05/dist/common/request-id.middleware.js'
import { tenantContextMiddleware } from '../../workhub-05/dist/common/tenant-context.js'
import { AppConfigModule } from '../../workhub-05/dist/config/config.module.js'
import { PrismaModule } from '../../workhub-05/dist/prisma/prisma.module.js'
import { PrismaService } from '../../workhub-05/dist/prisma/prisma.service.js'

// 只连接选修项目的本机练习库，故意不读取主线的 .env。
export const database = 'postgresql://workhub_app:local_lab@127.0.0.1:55407/course'

interface LabOptions {
  imports?: ModuleMetadata['imports']
  port?: number
  setup?: (app: NestFastifyApplication) => Promise<void>
}

export async function openLab(
  controllers: Type[],
  providers: Provider[],
  options: LabOptions = {},
) {
  @Module({
    imports: [
      AppConfigModule.forRoot({
        DATABASE_URL: database,
        JWT_SECRET: randomUUID(),
        REDIS_PORT: '56307',
        WORKER_ENABLED: 'false',
      }),
      PrismaModule,
      RequestContextModule,
      ...(options.imports ?? []),
    ],
    controllers,
    providers: [
      TokenService,
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: TenantGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
      { provide: APP_FILTER, useClass: HttpExceptionFilter },
      ...providers,
    ],
  })
  class LabModule {}

  const app = await NestFactory.create<NestFastifyApplication>(LabModule, new FastifyAdapter(), {
    logger: false,
    abortOnError: false,
  })
  app.use(requestIdMiddleware)
  app.use(tenantContextMiddleware)
  app.useGlobalPipes(new StandardSchemaValidationPipe())
  try {
    await options.setup?.(app)
    await app.listen(options.port ?? 0, '127.0.0.1')
    const url = await app.getUrl()
    const db = app.get(PrismaService)
    const tokens = app.get(TokenService)
    const tenant = async (slug: string) =>
      (await db.tenant.findUniqueOrThrow({ where: { slug } })).id

    async function actor(name: 'lin' | 'bo', tenantId: string) {
      const email = name + '@workhub.local'
      const { id: userId } = await db.user.findUniqueOrThrow({ where: { email } })
      const { accessToken } = await tokens.signAccessToken({ userId, email })
      const headers = { authorization: 'Bearer ' + accessToken, 'x-tenant-id': tenantId }
      const post = (path: string) =>
        fetch(url + path, { method: 'POST', headers, signal: AbortSignal.timeout(5000) })
      return { tenantId, userId, accessToken, headers, post }
    }

    function ticket(by: { userId: string; tenantId: string }, title: string) {
      return db.withTenant(by.tenantId, (tx) =>
        tx.ticket.create({ data: { tenantId: by.tenantId, createdById: by.userId, title } }),
      )
    }
    return { app, db, url, actor, tenant, ticket }
  } catch (error) {
    await app.close()
    throw error
  }
}
