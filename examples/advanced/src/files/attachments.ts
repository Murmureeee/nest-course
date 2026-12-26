import { randomUUID } from 'node:crypto'

import {
  ConflictException,
  Controller,
  HttpCode,
  NotFoundException,
  Optional,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'

import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { PrismaService } from '../../../workhub-05/dist/prisma/prisma.service.js'
import { Catalog } from './catalog.js'
import { Objects } from './objects.js'

export abstract class AttachmentNotices {
  abstract added(tenantId: string, ticketId: string, id: string): Promise<void>
}

@Controller('api')
export class Attachments {
  constructor(
    private readonly context: TenantContextService,
    private readonly db: PrismaService,
    private readonly objects: Objects,
    private readonly catalog: Catalog,
    @Optional() private readonly notices?: AttachmentNotices,
  ) {}

  private async ticket(ticketId: string) {
    const { tenantId } = this.context.requireTenant()
    const found = await this.db.withTenant(tenantId, (tx) =>
      tx.ticket.findFirst({
        where: { id: ticketId, tenantId, deletedAt: null },
        select: { id: true },
      }),
    )
    if (!found) throw new NotFoundException()
    return tenantId
  }

  @Post('tickets/:ticketId/attachments')
  async create(@Param('ticketId', ParseUUIDPipe) ticketId: string) {
    const tenantId = await this.ticket(ticketId)
    const { userId } = this.context.requireUser()
    const id = randomUUID()
    const key = [tenantId, ticketId, id].join('/')
    const url = await this.objects.upload(key)
    await this.catalog.add(tenantId, id, ticketId, userId)
    return { id, url }
  }

  private async visible(id: string) {
    const { tenantId } = this.context.requireTenant()
    const file = await this.catalog.find(tenantId, id)
    if (!file) throw new NotFoundException()
    await this.ticket(file.ticketId)
    const key = [tenantId, file.ticketId, id].join('/')
    return { ...file, tenantId, key }
  }

  @Post('attachments/:id/confirm')
  @HttpCode(200)
  async confirm(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.visible(id)
    if (file.userId !== this.context.requireUser().userId) throw new NotFoundException()
    await this.objects.check(file.key)
    if (!(await this.catalog.mark(file.tenantId, id))) {
      throw new ConflictException('附件已经确认')
    }
    await this.notices?.added(file.tenantId, file.ticketId, id)
    return { id }
  }

  @Post('attachments/:id/download')
  @HttpCode(200)
  async download(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.visible(id)
    if (!file.ready) throw new NotFoundException()
    return { url: await this.objects.download(file.key) }
  }
}
