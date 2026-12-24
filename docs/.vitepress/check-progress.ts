import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { createServer } from 'vitepress'

import { forFetch } from '../../examples/nest/loopback.ts'
import { openBrowser } from '../../scripts/browser.ts'
import { ids } from '../../scripts/chapters.ts'
import { readJournal, save, record } from '../../scripts/records.ts'

const journal = mkdtempSync(join(tmpdir(), 'nest-progress-test-'))
// Exercise the local dev server at its usual root even when CI built a Pages site.
process.env['COURSE_BASE'] = '/'
process.env['NEST_COURSE_TEST_JOURNAL'] = journal
try {
  const bound = await forFetch(async () => {
    const server = await createServer(resolve('docs'), { host: '127.0.0.1', port: 0 })
    try {
      await server.listen()
      const address = server.httpServer?.address()
      assert.ok(address && typeof address !== 'string')
      return { port: address.port, close: () => server.close() }
    } catch (error) {
      await server.close()
      throw error
    }
  })
  try {
    const origin = 'http://127.0.0.1:' + bound.port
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
      assert.match(await page.locator('.progress-area').innerText(), /13 *\/ *42/)
      for (const [last, first] of [
        ['02.11', '03.01'],
        ['03.08', '04.01'],
        ['04.10', '03.09'],
      ] as const) {
        let log = readJournal(journal)
        for (const id of ids.slice(0, ids.indexOf(last)))
          if (!log[id]) log = record(log, id, 'read')
        save(log, journal)
        await page.goto(origin + '/courses/' + last.replace('.', '/') + '.html')
        await page.getByRole('button', { name: '标记已读' }).click()
        await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
        await page.goto(origin)
        await page.reload()
        const jump = page.getByText('继续学习 ' + first)
        await jump.waitFor()
        assert.equal(
          await jump.getAttribute('href'),
          '/courses/' + first.replace('.', '/') + '.html',
        )
        await jump.click()
        await page.getByRole('heading', { level: 1, name: new RegExp(first) }).waitFor()
        assert.equal(readJournal(journal)['01.12']?.evidence, 'old-private-proof')
      }
      await page.getByRole('button', { name: '标记已读' }).click()
      await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
      await page.goto(origin)
      await page.getByText('继续学习 02.01').waitFor()
      assert.equal(Object.keys(readJournal(journal)).length, 42)
      console.log(
        '临时档案通过，刷新接续 01.02、02.01、02.02、03.01、04.01、03.09，读完回补 02.01，保留旧证据。',
      )
    } finally {
      await browser.close()
    }
  } finally {
    await bound.close()
  }
} finally {
  rmSync(journal, { recursive: true, force: true })
}
