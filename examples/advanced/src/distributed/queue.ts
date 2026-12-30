import { randomUUID } from 'node:crypto'

import { ConfigService } from '@nestjs/config'
import amqp, { type ConfirmChannel } from 'amqplib'
import { z } from 'zod'

import { parseAppConfig } from '../../../workhub-05/dist/config/config.schema.js'
import { AppConfigService } from '../../../workhub-05/dist/config/config.service.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'
import { database } from '../lab.js'

export const queue = 'course.claimed.acme'
export const Claimed = z.object({
  event_id: z.uuid(),
  tenant_id: z.uuid(),
  ticket_id: z.uuid(),
  actor_id: z.uuid(),
})

export async function withQueue(
  work: (db: PrismaService, tenantId: string, channel: ConfirmChannel) => Promise<void>,
) {
  const connection = await amqp.connect('amqp://course:local_queue@127.0.0.1:55672', {
    timeout: 5000,
  })
  const values = parseAppConfig({ DATABASE_URL: database, JWT_SECRET: randomUUID() })
  const config = new AppConfigService(new ConfigService(values))
  const db = new PrismaService(config)
  try {
    const { id } = await db.tenant.findUniqueOrThrow({ where: { slug: 'acme' } })
    const channel = await connection.createConfirmChannel()
    await channel.assertQueue(queue, { durable: true })
    await work(db, id, channel)
    await channel.close()
  } finally {
    await connection.close()
    await db.$disconnect()
  }
}
