import { StandardSchemaValidationPipe, type Type } from '@nestjs/common'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'
// @imports

export const features: Type[] = [/* @modules */]

export function configure(app: NestFastifyApplication) {
  app.useGlobalPipes(new StandardSchemaValidationPipe())
  // @setup
}
