import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

import { withServer } from '../examples/http/listen.ts'
import { openBrowser } from './browser.ts'

const root = resolve('docs/.vitepress/dist')
const base = process.env['COURSE_BASE'] ?? '/'
const proof = resolve('.artifacts')
mkdirSync(proof, { recursive: true })
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const server = createServer((req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname
  if (!path.startsWith(base)) {
    res.writeHead(404).end()
    return
  }
  const file = resolve(root, path.slice(base.length) + (path.endsWith('/') ? 'index.html' : ''))
  if (!file.startsWith(root + sep) || !existsSync(file) || !(extname(file) in types)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream')
  res.end(readFileSync(file))
})
assert.ok(existsSync(join(root, 'index.html')), '先执行 pnpm build')
await withServer(server, async (origin) => {
  const site = origin + base
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 940 } })
    page.setDefaultTimeout(7500)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (req) => {
      if (req.url().includes('/__study/')) errors.push('静态站不应访问学习档案 ' + req.url())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(String(res.status()) + ' ' + res.url())
    })
    await page.goto(site, { waitUntil: 'networkidle' })
    await page.locator('.intro h1').waitFor()
    assert.equal(
      await page.locator('.lesson-link').getAttribute('href'),
      base + 'courses/01/01.html',
    )
    assert.equal(await page.locator('.syllabus').getAttribute('href'), base + 'roadmap/')
    assert.equal(await page.locator('.trails header a').getAttribute('href'), base + 'guide/')
    for (const link of await page.locator('a.trail').all()) {
      assert.ok((await link.getAttribute('href'))?.startsWith(base + 'roadmap/'))
    }
    const icon = await page.locator('link[rel="icon"]').getAttribute('href')
    assert.equal(icon, base + 'nest-lab.svg')
    assert.equal((await page.request.get(origin + icon)).status(), 200)
    await page.screenshot({ path: join(proof, 'desktop.png') })
    for (const [label, status] of [
      ['查无此人', '404'],
      ['非法页码', '400'],
      ['翻到第二页', '200'],
      ['读取用户', '200'],
    ] as const) {
      await page.getByRole('button', { name: label, exact: true }).click()
      assert.ok((await page.locator('.bench-out').innerText()).includes(status))
    }
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({
      path: join(proof, 'mobile.png'),
      fullPage: true,
      animations: 'disabled',
    })
    await page.locator('.lesson-link').click()
    await page.locator('.vp-doc h1').waitFor()
    assert.match(await page.locator('.vp-doc h1').innerText(), /01\.01/)
    assert.match(await page.locator('.read-mark').innerText(), /pnpm learn 01\.01 read/)
    await page.locator('.diagram img').first().waitFor()
    assert.ok(
      await page
        .locator('.diagram img')
        .first()
        .evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0),
    )
    await page.locator('.vp-doc details summary').first().click()
    assert.ok(await page.locator('.vp-doc details[open]').count())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.setViewportSize({ width: 1360, height: 900 })
    await page.goto(site + 'roadmap/', { waitUntil: 'networkidle' })
    assert.equal(await page.locator('.vp-doc tbody tr').count(), 17)
    await page.locator('.diagram img').first().waitFor()
    await page.locator('.DocSearch-Button').first().click()
    await page.locator('#localsearch-input').fill('工单收件箱')
    const result = page.locator('a.result').first()
    await result.waitFor()
    assert.ok((await result.getAttribute('href'))?.startsWith(base))
    await page.keyboard.press('Escape')
    await page.goto(site + 'courses/01/05.html', { waitUntil: 'networkidle' })
    assert.match(await page.locator('.vp-doc').innerText(), /createServer/)
    await page.screenshot({ path: join(proof, 'lesson.png') })
    await page.goto(site + 'guide/', { waitUntil: 'networkidle' })
    const article = page.locator('.vp-doc')
    assert.match(await article.innerText(), /无需 AI/)
    await article.getByRole('link', { name: '可选同步与看板' }).click()
    await article.getByText('pnpm student:sync', { exact: false }).first().waitFor()
    await page.goto(site + 'assessments/phase-01.html', { waitUntil: 'networkidle' })
    assert.match(await article.innerText(), /pnpm assess/)
    await article.locator('details summary').first().click()
    assert.match(await article.locator('details[open]').innerText(), /res.ok/)
    assert.deepEqual(errors, [])
    writeFileSync(
      join(proof, 'verified.json'),
      JSON.stringify(
        {
          timestamp: new Date(),
          base,
          screens: ['desktop', 'mobile', 'lesson'],
          tested: [
            'site links, icon and static progress',
            '200/400/404',
            'mobile navigation',
            'Mermaid',
            'hint',
            '17 milestones',
            'search',
            'code inclusion',
            'local learning and optional sync',
            'self-assessment rubric',
          ],
          errors,
        },
        null,
        2,
      ),
    )
    console.log('站点验证通过。桌面与移动截图、验证摘要保存在 .artifacts/')
  } finally {
    await browser.close()
  }
})
