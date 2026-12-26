import { Injectable } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'

import { log } from '../common/log.js'
import { AppConfigService } from '../config/config.service.js'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class OverdueService {
  private running: Promise<void> | undefined
  private stopped = false

  constructor(
    private readonly config: AppConfigService,
    private readonly prisma: PrismaService,
  ) {}

  @Interval(5000)
  async check() {
    const url = this.config.get('NOTIFY_URL')
    if (!url || this.stopped) return
    if (this.running) {
      log.info({ event: 'scan.skipped' })
      return
    }
    this.running = this.scan(url)
    try {
      await this.running
    } catch {
      log.error({ event: 'scan.failed' })
    } finally {
      this.running = undefined
    }
  }

  private async scan(url: string) {
    const before = new Date(Date.now() - this.config.get('OVERDUE_SECONDS') * 1000)
    const tenants = await this.prisma.tenant.findMany({ select: { id: true } })
    for (const { id: tenantId } of tenants) {
      if (this.stopped) return
      const count = await this.prisma.withTenant(tenantId, (tx) =>
        tx.ticket.count({
          where: { tenantId, deletedAt: null, status: 'open', createdAt: { lt: before } },
        }),
      )
      if (count === 0) continue

      const signal = AbortSignal.timeout(800)
      try {
        const response = await fetch(url, {
          method: 'POST',
          signal,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ tenantId, count }),
        })
        await response.body?.cancel()
        log.info({
          event: response.ok ? 'scan.sent' : 'scan.rejected',
          tenantId,
          count,
          status: response.status,
        })
      } catch {
        log.warn({ event: signal.aborted ? 'scan.timeout' : 'scan.unreachable', tenantId })
      }
    }
  }

  async stop() {
    this.stopped = true
    await this.running?.catch(() => undefined)
  }
}
