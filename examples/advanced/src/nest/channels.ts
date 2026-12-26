import {
  type DynamicModule,
  Inject,
  Injectable,
  Module,
  type OnModuleInit,
  type Type,
} from '@nestjs/common'
import { DiscoveryModule, DiscoveryService } from '@nestjs/core'

import type { ClaimNotices } from '../../../workhub-05/dist/tickets/claim-notices.js'

export type Notice = Parameters<ClaimNotices['enqueue']>[0]
export const Channel = DiscoveryService.createDecorator<string>()
const ENABLED = Symbol('enabled')

export abstract class NoticeChannel {
  abstract send(data: Notice): Promise<void>
}

@Injectable()
export class Dispatch implements OnModuleInit {
  private readonly channels = new Map<string, NoticeChannel>()

  constructor(
    private readonly discovery: DiscoveryService,
    @Inject(ENABLED) private readonly enabled: string[],
  ) {}

  onModuleInit() {
    const providers = this.discovery.getProviders({ metadataKey: Channel.KEY })
    for (const provider of providers) {
      const name = this.discovery.getMetadataByDecorator(Channel, provider)
      const instance: unknown = provider.instance
      if (!name || !(instance instanceof NoticeChannel)) throw new Error('请检查渠道名和实现类')
      const first = this.channels.get(name)
      if (first) {
        throw new Error(
          `渠道 ${name} 重复：${first.constructor.name} / ${instance.constructor.name}`,
        )
      }
      this.channels.set(name, instance)
    }
    for (const name of this.enabled) {
      if (!this.channels.has(name)) throw new Error('渠道未注册：' + name)
    }
  }

  async send(data: Notice) {
    for (const name of this.enabled) {
      const channel = this.channels.get(name)
      if (channel) await channel.send(data)
    }
  }
}

@Module({})
export class NoticeModule {
  static register(handlers: Type<NoticeChannel>[], enabled: string[]): DynamicModule {
    return {
      module: NoticeModule,
      imports: [DiscoveryModule],
      providers: [...handlers, { provide: ENABLED, useValue: [...new Set(enabled)] }, Dispatch],
      exports: [Dispatch],
    }
  }
}
