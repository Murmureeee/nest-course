import { Controller, Get, Headers, Inject } from '@nestjs/common'
import type { Pool } from 'pg'

import { TenantContextService } from '../../../workhub-05/dist/common/tenant-context.js'
import { Traces } from './traces.js'

export const POOL = Symbol('tickets pool')

@Controller('api/tickets')
export class List {
  constructor(
    @Inject(POOL) private readonly pool: Pool,
    private readonly tenant: TenantContextService,
    private readonly spans: Traces,
  ) {}

  @Get()
  async page(@Headers('x-request-id') id: string) {
    const { tenantId } = this.tenant.requireTenant()
    const request = this.spans.tracer.startSpan('tickets.list', {
      attributes: { 'request.id': id },
    })
    try {
      const client = await this.spans.part(request, 'pool.acquire', () => this.pool.connect())
      try {
        return await this.spans.part(request, 'db.page', async () => {
          await client.query('BEGIN')
          await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId])
          // 只为复现实验，让每次查询稳定地多占用 20 毫秒连接。
          if (!process.argv.includes('--no-delay')) await client.query('SELECT pg_sleep(0.020)')
          const result = await client.query<{ id: string; title: string; tenantId: string }>(
            `SELECT id, title, tenant_id AS "tenantId" FROM tickets
             WHERE tenant_id = $1 AND deleted_at IS NULL
             ORDER BY created_at DESC, id DESC LIMIT 20`,
            [tenantId],
          )
          await client.query('COMMIT')
          return result.rows
        })
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally {
        client.release()
      }
    } finally {
      request.end()
    }
  }
}
