import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'

import { z } from 'zod'

import type { openLab } from '../lab.js'
import { Catalog } from './catalog.js'
import { Objects } from './objects.js'

type Lab = Awaited<ReturnType<typeof openLab>>

export async function exercise(lab: Lab, afterConfirm?: (fileId: string) => Promise<void>) {
  const objects = lab.app.get(Objects)
  let own: { tenant: string; id: string; key: string } | undefined
  try {
    await objects.prepare()
    const acme = await lab.tenant('acme')
    const nova = await lab.tenant('nova')
    const lin = await lab.actor('lin', acme)
    const bo = await lab.actor('bo', nova)
    const ticket = await lab.ticket(lin, '等待截图')
    const createPath = '/api/tickets/' + ticket.id + '/attachments'
    assert.equal((await bo.post(createPath)).status, 404)
    const start = await lin.post(createPath)
    assert.equal(start.status, 201)
    const file = z.object({ id: z.uuid(), url: z.url() }).parse(await start.json())
    own = { tenant: acme, id: file.id, key: [acme, ticket.id, file.id].join('/') }
    const path = '/api/attachments/' + file.id
    const premature = await lin.post(path + '/confirm')
    assert.equal(premature.status, 409)
    assert.equal((await lin.post(path + '/download')).status, 404)

    const large = process.argv.includes('--large')
    const body = large ? 'a'.repeat(1024 * 1024 + 1) : '工单截图的替身'
    const put = () => fetch(file.url, { method: 'PUT', headers: { 'if-none-match': '*' }, body })
    const upload = await put()
    assert.equal(upload.status, 200)
    if (large) {
      const refused = await lin.post(path + '/confirm')
      assert.equal(refused.status, 409)
      console.log('超出 1 MiB，存储端收到文件', upload.status, 'WorkHub 拒绝确认', refused.status)
      return
    }
    const overwrite = await put()
    assert.equal(overwrite.status, 412)
    const confirmed = await lin.post(path + '/confirm')
    assert.equal(confirmed.status, 200)
    assert.equal((await lin.post(path + '/confirm')).status, 409)
    console.log('提前确认、上传、覆盖、正式确认', [
      premature.status,
      upload.status,
      overwrite.status,
      confirmed.status,
    ])

    await afterConfirm?.(file.id)
    if (process.argv.includes('--upload-only')) return
    const foreign = await bo.post(path + '/download')
    assert.equal(foreign.status, 404)
    const ready = await lin.post(path + '/download')
    assert.equal(ready.status, 200)
    const { url } = z.object({ url: z.url() }).parse(await ready.json())
    const first = await fetch(url)
    assert.equal(first.status, 200)
    assert.equal(await first.text(), body)
    const direct = await fetch(url.split('?')[0] ?? '')
    assert.equal(direct.status, 403)
    await wait(3500)
    const late = await fetch(url)
    assert.equal(late.status, 403)
    console.log('跨公司申请、有效链接、无签名、原链接过期', [
      foreign.status,
      first.status,
      direct.status,
      late.status,
    ])
    const renewed = await lin.post(path + '/download')
    assert.equal(renewed.status, 200)
    const fresh = z.object({ url: z.url() }).parse(await renewed.json())
    const retry = await fetch(fresh.url)
    assert.equal(retry.status, 200)
    assert.equal(await retry.text(), body)
    console.log('同一份附件，重新申请后下载', retry.status)
    if (process.argv.includes('--deleted')) {
      await lab.db.withTenant(acme, (tx) =>
        tx.ticket.update({ where: { id: ticket.id }, data: { deletedAt: new Date() } }),
      )
      const denied = await lin.post(path + '/download')
      const previous = await fetch(fresh.url)
      assert.equal(denied.status, 404)
      assert.equal(previous.status, 200)
      assert.equal(await previous.text(), body)
      console.log('工单软删除，新申请和未过期链接', denied.status, previous.status)
    }
  } finally {
    if (own) {
      await lab.app.get(Catalog).forget(own.tenant, own.id)
      await objects.remove(own.key)
    }
  }
}
