import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { createServer } from 'vitepress'

import { openBrowser } from '../../scripts/browser.ts'
import { readJournal, save, record } from '../../scripts/records.ts'

const journal = mkdtempSync(join(tmpdir(), 'nest-progress-test-'))
// Exercise the local dev server at its usual root even when CI built a Pages site.
process.env['COURSE_BASE'] = '/'
process.env['NEST_COURSE_TEST_JOURNAL'] = journal
const server = await createServer(resolve('docs'), { host: '127.0.0.1', port: 0 })
try {
  await server.listen()
  const address = server.httpServer?.address()
  assert.ok(address && typeof address !== 'string')
  const origin = 'http://127.0.0.1:' + address.port
  const browser = await openBrowser()
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.goto(origin + '/courses/01/01.html')
    await page.getByRole('button', { name: '标记已读' }).click()
    await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
    assert.equal(readJournal(journal)['01.01']?.state, 'read')
    await page.goto(origin)
    await page.getByText('继续学习 01.02').waitFor()
    await page.reload()
    await page.getByText('继续学习 01.02').waitFor()
    assert.equal((await fetch(origin + '/__study/summary')).status, 403)
    let previous = readJournal(journal)
    for (let n = 1; n <= 12; n++)
      previous = record(
        previous,
        '01.' + String(n).padStart(2, '0'),
        'pass',
        3,
        'old-private-proof',
      )
    save(previous, journal)
    await page.reload()
    const next = page.getByText('继续学习 02.01')
    await next.waitFor()
    assert.equal(await next.getAttribute('href'), '/courses/02/01.html')
    await next.click()
    await page.getByRole('button', { name: '标记已读' }).click()
    await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
    await page.reload()
    await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
    const updated = readJournal(journal)
    assert.equal(updated['02.01']?.level, 0)
    assert.equal(updated['01.12']?.evidence, 'old-private-proof')
    const result = await page.request.get(origin + '/__study/summary', {
      headers: { 'x-study': '1' },
    })
    assert.equal(result.status(), 200)
    assert.doesNotMatch(await result.text(), /old-private-proof/)
    await page.goto(origin)
    await page.getByText('继续学习 02.02').waitFor()
    assert.match(await page.locator('.progress-area').innerText(), /13 *\/ *23/)
    console.log('临时档案验证通过，刷新可继续 01.02，旧档接续 02.01、02.02，证据不外露。')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
  rmSync(journal, { recursive: true, force: true })
}
