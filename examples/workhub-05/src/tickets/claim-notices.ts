import type { OnModuleDestroy } from '@nestjs/common'
import { Queue, Worker } from 'bullmq'

import { log } from '../common/log.js'
import { AppConfigService } from '../config/config.service.js'
import { ConsoleTicketNotifier, type TicketEvent, type TicketNotifier } from './ticket-notifier.js'

export interface Notice {
  tenantId: string
  ticketId: string
  userId: string
}

export class ClaimNotices implements TicketNotifier, OnModuleDestroy {
  private readonly immediate = new ConsoleTicketNotifier()
  private readonly queue: Queue<Notice>
  private readonly worker?: Worker<Notice>

  constructor(config: AppConfigService) {
    const connection = { host: config.get('REDIS_HOST'), port: config.get('REDIS_PORT') }
    this.queue = new Queue<Notice>('workhub-claims', {
      connection: { ...connection, maxRetriesPerRequest: 1, enableOfflineQueue: false },
    })
    this.queue.on('error', () => log.warn({ event: 'queue.error' }))

    if (config.get('WORKER_ENABLED')) {
      this.worker = new Worker<Notice>(
        'workhub-claims',
        async (job) => {
          log.info({ event: 'notice.printed', jobId: job.id, ...job.data })
        },
        { connection },
      )
      this.worker.on('error', () => log.warn({ event: 'worker.error' }))
    }
  }

  async notify(event: TicketEvent) {
    if (event.type === 'created') return this.immediate.notify(event)
    const data = { tenantId: event.tenantId, ticketId: event.ticketId, userId: event.actorId }
    try {
      const job = await this.queue.add('claimed', data, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 500 },
        removeOnComplete: 100,
        removeOnFail: 100,
      })
      log.info({ event: 'notice.queued', jobId: job.id, ticketId: data.ticketId })
    } catch {
      log.error({ event: 'notice.enqueue_failed', ticketId: data.ticketId })
    }
  }

  async onModuleDestroy() {
    await this.worker?.close()
    await this.queue.close()
  }
}
