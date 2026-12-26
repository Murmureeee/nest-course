import {
  ConflictException,
  Controller,
  HttpCode,
  Injectable,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'

import { Roles } from '../../../workhub-05/dist/auth/auth.decorators.js'
import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { type Action, type Command, handle, type Notices, RuleError } from './review.js'
import { PrismaStore } from './store.js'

@Injectable()
export class LocalNotices implements Notices {
  readonly messages: Command[] = []
  async send(command: Command) {
    this.messages.push(command)
  }
}

@Controller('api/tickets')
export class ReviewController {
  constructor(
    private readonly context: TenantContextService,
    private readonly store: PrismaStore,
    private readonly notices: LocalNotices,
  ) {}

  @Post(':id/approve')
  @HttpCode(200)
  @Roles('owner', 'admin')
  approve(@Param('id', ParseUUIDPipe) id: string) {
    return this.apply(id, 'approve')
  }

  @Post(':id/claim')
  @HttpCode(200)
  @Roles('owner', 'admin', 'agent')
  claim(@Param('id', ParseUUIDPipe) id: string) {
    return this.apply(id, 'claim')
  }

  private async apply(ticketId: string, action: Action) {
    const { tenantId } = this.context.requireTenant()
    const { userId: actorId } = this.context.requireUser()
    try {
      const change = await handle({ tenantId, ticketId, actorId, action }, this.store, this.notices)
      return { change, actorId }
    } catch (error) {
      if (error instanceof RuleError) throw new ConflictException(error.message)
      throw error
    }
  }
}
