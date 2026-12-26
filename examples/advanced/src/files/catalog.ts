import { Injectable } from '@nestjs/common'

import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'

type File = { ticketId: string; userId: string; ready: boolean }

@Injectable()
export class Catalog {
  constructor(private readonly db: PrismaService) {}

  async add(tenantId: string, id: string, ticketId: string, userId: string) {
    await this.db.withTenant(
      tenantId,
      (tx) => tx.$executeRaw`
      INSERT INTO course_attachments (id, tenant_id, ticket_id, user_id)
      VALUES (${id}::uuid, ${tenantId}::uuid, ${ticketId}::uuid, ${userId}::uuid)`,
    )
  }

  async find(tenantId: string, id: string) {
    const [row] = await this.db.withTenant(
      tenantId,
      (tx) => tx.$queryRaw<File[]>`
      SELECT ticket_id AS "ticketId", user_id AS "userId", ready
      FROM course_attachments WHERE tenant_id = ${tenantId}::uuid AND id = ${id}::uuid`,
    )
    return row
  }

  async mark(tenantId: string, id: string) {
    const count = await this.db.withTenant(
      tenantId,
      (tx) => tx.$executeRaw`
      UPDATE course_attachments SET ready = true
      WHERE tenant_id = ${tenantId}::uuid AND id = ${id}::uuid AND NOT ready`,
    )
    return count === 1
  }

  async forget(tenantId: string, id: string) {
    await this.db.withTenant(
      tenantId,
      (tx) => tx.$executeRaw`
      DELETE FROM course_attachments WHERE tenant_id = ${tenantId}::uuid AND id = ${id}::uuid`,
    )
  }
}
