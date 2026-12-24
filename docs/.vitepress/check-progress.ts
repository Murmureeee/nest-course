import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { createServer } from 'vitepress'

import { openBrowser } from '../../scripts/browser.ts'
import { readJournal } from '../../scripts/records.ts'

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
    console.log('独立临时学习记录验证通过，刷新后可以继续 01.02。')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
  rmSync(journal, { recursive: true, force: true })
}
