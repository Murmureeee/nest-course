import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { createServer } from 'vitepress'

import { forFetch } from '../../examples/nest/loopback.ts'
import { openBrowser } from '../../scripts/browser.ts'
import { ids, lesson, lessons, phases } from '../../scripts/chapters.ts'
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
      await page.goto(origin, { waitUntil: 'networkidle' })
      await page.locator('.vp-doc .start-actions a').first().click()
      await page.waitForURL(origin + '/guide/')
      await page.locator('.vp-doc .start-actions a').first().click()
      await page.waitForURL(origin + '/courses/01/01.html')
      assert.deepEqual(readJournal(journal), {})
      await page.getByRole('button', { name: '标记已读' }).click()
      await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
      assert.equal(readJournal(journal)['01.01']?.state, 'read')
      await page.goto(origin)
      await page.getByText('继续学习 01.02').waitFor()
      await page.reload()
      await page.getByText('继续学习 01.02').waitFor()
      assert.equal((await fetch(origin + '/__study/summary')).status, 403)
      let previous = readJournal(journal)
      for (const row of phases[0]!.lessons)
        previous = record(previous, row.id, 'pass', 3, 'old-private-proof')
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
      assert.equal(updated[phases[0]!.lessons.at(-1)!.storage]?.evidence, 'old-private-proof')
      const result = await page.request.get(origin + '/__study/summary', {
        headers: { 'x-study': '1' },
      })
      assert.equal(result.status(), 200)
      assert.doesNotMatch(await result.text(), /old-private-proof/)
      await page.goto(origin)
      await page.getByText('继续学习 02.02').waitFor()
      assert.ok(
        (await page.locator('.progress-area').innerText()).includes(
          phases[0]!.lessons.length + 1 + ' / ' + ids.length,
        ),
      )
      const boundaries = phases.slice(1, -1).map((phase) => phase.lessons.at(-1)!.id)
      for (const [index, last] of ids.entries()) {
        const first = ids[index + 1]
        if (!first || (!boundaries.includes(last) && lesson(first).storage === first)) continue
        let log = readJournal(journal)
        for (const id of ids.slice(0, ids.indexOf(last)))
          if (!log[lesson(id).storage]) log = record(log, id, 'read')
        save(log, journal)
        await page.goto(origin + lesson(last).link + '.html')
        await page.getByRole('button', { name: '标记已读' }).click()
        await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
        await page.goto(origin)
        await page.reload()
        const jump = page.getByText('继续学习 ' + first)
        await jump.waitFor()
        assert.equal(await jump.getAttribute('href'), lesson(first).link + '.html')
        await jump.click()
        await page.getByRole('heading', { level: 1, name: new RegExp(first) }).waitFor()
        assert.equal(
          readJournal(journal)[phases[0]!.lessons.at(-1)!.storage]?.evidence,
          'old-private-proof',
        )
      }
      const remaining = readJournal(journal)
      for (const row of lessons.slice(0, -1))
        if (!remaining[row.storage]) Object.assign(remaining, record(remaining, row.id, 'read'))
      save(remaining, journal)
      await page.goto(origin + lessons.at(-1)!.link + '.html')
      await page.getByRole('button', { name: '标记已读' }).click()
      await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
      await page.goto(origin)
      await page.getByText('继续学习 02.01').waitFor()
      const complete = readJournal(journal)
      assert.equal(Object.keys(complete).length, lessons.length)
      assert.equal(complete['03.09']?.state, 'read')
      // 历史设备的四项进度有不同状态。旧链接重读也不能改变证据。
      const old = record(
        complete,
        lessons.find((row) => row.storage === '03.08')!.id,
        'pass',
        4,
        'private-factory',
      )
      const merged = record(old, '05.01', 'pass', 3, 'private-ioc')
      delete merged['03.07']
      save(merged, journal)
      await page.goto(origin)
      const resume = page.getByText(
        '继续学习 ' + lessons.find((row) => row.storage === '03.07')!.id,
      )
      await resume.click()
      await page.waitForURL(origin + '/courses/03/metadata.html')
      await page.getByRole('button', { name: '标记已读' }).click()
      await page.locator('.read-mark').getByText('已读', { exact: true }).waitFor()
      const oldHash = '?from=bookmark#' + encodeURIComponent('独立练习')
      await page.goto(origin + '/courses/03/08.html' + oldHash)
      await page.waitForURL(origin + '/courses/03/factory.html' + oldHash)
      await page.locator('.read-mark').getByText('已验收 · 等级 4').waitFor()
      const recovered = readJournal(journal)
      assert.equal(recovered['03.08']?.evidence, 'private-factory')
      assert.equal(recovered['03.09']?.evidence, 'private-ioc')
      assert.equal(recovered['03.07']?.level, 0)
      const review = await page.request.get(origin + '/__study/summary', {
        headers: { 'x-study': '1' },
      })
      assert.doesNotMatch(await review.text(), /private-/)
      for (const row of lessons) {
        if (recovered[row.storage]?.state !== 'pass')
          Object.assign(recovered, record(recovered, row.id, 'pass', 3, 'demo'))
      }
      save(recovered, journal)
      await page.goto(origin)
      await page.getByText('复盘与后续大纲').click()
      await page.waitForURL(origin + '/roadmap/')
      console.log('隔离档案已验证跨阶段、旧档与旧链接、补练、全部通过后复盘及证据隐私。')
    } finally {
      await browser.close()
    }
  } finally {
    await bound.close()
  }
} finally {
  rmSync(journal, { recursive: true, force: true })
}
