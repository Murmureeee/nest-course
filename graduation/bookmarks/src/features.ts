import { StandardSchemaValidationPipe, type Type } from '@nestjs/common'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'

export const features: Type[] = []

export function configure(app: NestFastifyApplication) {
  app.useGlobalPipes(new StandardSchemaValidationPipe())
}
