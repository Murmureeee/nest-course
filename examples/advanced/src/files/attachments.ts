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
import { Objects } from './objects.js'

export abstract class AttachmentNotices {
  abstract added(tenantId: string, ticketId: string, id: string): Promise<void>
}

interface Attachment {
  tenantId: string
  ticketId: string
  userId: string
  key: string
  ready: boolean
}

@Controller('api')
export class Attachments {
  private readonly files = new Map<string, Attachment>()

  constructor(
    private readonly context: TenantContextService,
    private readonly db: PrismaService,
    private readonly objects: Objects,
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
    this.files.set(id, { tenantId, ticketId, userId, key, ready: false })
    return { id, url: await this.objects.upload(key) }
  }

  private async visible(id: string) {
    const file = this.files.get(id)
    if (!file || file.tenantId !== this.context.requireTenant().tenantId)
      throw new NotFoundException()
    await this.ticket(file.ticketId)
    return file
  }

  @Post('attachments/:id/confirm')
  @HttpCode(200)
  async confirm(@Param('id', ParseUUIDPipe) id: string) {
    const file = await this.visible(id)
    if (file.userId !== this.context.requireUser().userId) throw new NotFoundException()
    await this.objects.check(file.key)
    if (file.ready) throw new ConflictException('附件已经确认')
    file.ready = true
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
