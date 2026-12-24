import 'reflect-metadata'
import { Controller, Get, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify'

@Controller('api/v1')
export class Health {
  @Get('health')
  read() {
    return { status: 'ok' }
  }
}
@Module({ controllers: [Health] })
class Root {}

export function createHealth() {
  return NestFactory.create<NestFastifyApplication>(Root, new FastifyAdapter(), {
    logger: false,
    abortOnError: false,
  })
}
if (import.meta.main) {
  const app = await createHealth()
  await app.listen(3104, '127.0.0.1')
  console.log(await app.getUrl())
}
