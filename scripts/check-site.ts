import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

import { withServer } from '../examples/http/listen.ts'
import { openBrowser } from './browser.ts'
import { ids } from './chapters.ts'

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
    const demo = page.getByRole('region', { name: '第一次请求' })
    const response = demo.getByRole('status')
    assert.match(await response.innerText(), /200[\s\S]*Lin/)
    await demo.getByRole('button', { name: '用户 99' }).click()
    assert.match(await response.innerText(), /404[\s\S]*USER_NOT_FOUND/)
    await demo.getByRole('button', { name: '停止服务' }).click()
    assert.match(await response.innerText(), /没有收到 HTTP 响应/)
    assert.doesNotMatch(await response.innerText(), /404|200|USER_NOT_FOUND/)
    await demo.getByRole('button', { name: '用户 2' }).click()
    assert.match(await response.innerText(), /没有收到 HTTP 响应/)
    await demo.getByRole('button', { name: '启动服务' }).click()
    assert.match(await response.innerText(), /200[\s\S]*Mei/)
    await demo.screenshot({ path: join(proof, 'first-request.png') })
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
    await page.getByRole('link', { name: '几行 JavaScript 读懂一条记录' }).click()
    const article = page.locator('.vp-doc')
    await article.getByRole('link', { name: '第一课的客户端' }).click()
    await page.waitForURL(site + 'courses/01/01.html#client')
    await article.locator('#client').waitFor()
    async function checkLesson(id: string) {
      const example = article.locator('details summary', { hasText: '对照推理' }).first()
      const task = article.getByRole('heading', { name: /独立练习/, level: 2 })
      const hint = article.locator('details summary', { hasText: '提示一' }).first()
      const index = ids.indexOf(id)
      assert.ok(index >= 0, id)
      const expected = ids[index + 1]
      const nextPath = expected ? 'courses/' + expected.replace('.', '/') : 'roadmap/05'
      assert.equal(
        await page.locator('.VPDocFooter a.next').getAttribute('href'),
        base + nextPath + '.html',
        id,
      )
      assert.ok(await example.count(), id + ' 缺少可供核对的推理')
      const code = article.locator('pre code').first()
      if (await code.count()) {
        assert.equal(
          await code.evaluate((el) => getComputedStyle(el).fontVariantLigatures),
          'none',
          id,
        )
      }
      assert.ok(await hint.count(), id + ' 缺少独立练习的第一级提示')
      const order = await example.or(task).or(hint).allTextContents()
      assert.match(order[0] ?? '', /对照推理/, id)
      assert.match(order[1] ?? '', /独立练习/, id)
      assert.match(order[2] ?? '', /提示一/, id)
      for (const toggle of [example, hint]) {
        assert.equal(await article.locator('details[open]').count(), 0, id)
        await toggle.click()
        const content = article.locator('details[open] p').first()
        assert.ok(await content.isVisible(), id + ' 展开后应能直接阅读解释')
        assert.ok((await content.innerText()).trim(), id)
        await toggle.click()
      }
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        id + ' 页面溢出',
      )
    }
    for (let n = 1; n <= 12; n++) {
      const lesson = String(n).padStart(2, '0')
      await page.goto(site + 'courses/01/' + lesson + '.html')
      await checkLesson('01.' + lesson)
    }
    for (const [lesson, entry, guide, code, back, destination] of [
      [
        '01/08',
        '从字节中取出姓名',
        'http#body',
        'Buffer.concat(parts)',
        '01.08 换正文做实验',
        'practice',
      ],
      ['02/05', '读懂一项任务', 'jobs#task', 'async function sign', '02.05 逐项验证', 'practice'],
      [
        '02/07',
        '一个字节什么时候能到',
        'stream#read',
        "source.end('B')",
        '02.07 用户导出实验',
        'measure',
      ],
    ] as const) {
      await page.goto(site + 'courses/' + lesson + '.html')
      await article.getByRole('link', { name: entry, exact: true }).click()
      await page.waitForURL(site + 'guide/' + guide.replace('#', '.html#'))
      await article.locator('#' + guide.split('#')[1]).waitFor()
      assert.ok(
        (await article.locator('pre').allTextContents()).some((text) => text.includes(code)),
        guide,
      )
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        guide,
      )
      await article.getByRole('link', { name: back, exact: true }).click()
      await page.waitForURL(site + 'courses/' + lesson + '.html#' + destination)
      await article.locator('#' + destination).waitFor()
    }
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
    assert.match(await article.innerText(), /无需 AI/)
    assert.equal(await article.locator('#bridge + p + ul li').count(), 5)
    await article.getByRole('link', { name: '按场景复习' }).click()
    await article.getByRole('heading', { level: 1, name: '复习与面试' }).waitFor()
    await article.getByRole('link', { name: '下载还是慢', exact: true }).click()
    await page.waitForURL(site + 'guide/review.html#download')
    assert.equal(await article.locator('details[open]').count(), 0)
    await article.locator('summary', { hasText: '下载' }).click()
    assert.match(await article.locator('details[open]').innerText(), /pnpm lab:node/)
    await article.locator('details[open]').getByRole('link', { name: /02.07/ }).click()
    await article.getByRole('heading', { level: 1, name: /02.07/ }).waitFor()
    await page.goto(site + 'guide/', { waitUntil: 'networkidle' })
    await article.getByRole('link', { name: '可选同步与看板' }).click()
    await article.getByText('pnpm student:sync', { exact: false }).first().waitFor()
    await page.goto(site + 'assessments/phase-01.html', { waitUntil: 'networkidle' })
    assert.match(await article.innerText(), /pnpm assess/)
    await article.locator('details summary', { hasText: '每题同时检查机制和反例' }).click()
    assert.match(await article.locator('details[open]').innerText(), /res.ok/)
    await page.goto(site, { waitUntil: 'networkidle' })
    const nodePath = page.locator('a.trail', { hasText: 'Node.js 核心原理' })
    assert.equal(await nodePath.count(), 1, '首页需要独立的第二阶段入口')
    await nodePath.click()
    await article.getByRole('link', { name: /02.07 Stream/ }).click()
    await article.getByRole('heading', { level: 1, name: /02.07/ }).waitFor()
    assert.match(await article.innerText(), /writableLength/)
    const source = article.locator('details summary', { hasText: '两条发送路径' })
    await source.click()
    assert.match(
      await article.locator('details[open]').innerText(),
      /await pipeline\(source, res\)/,
    )
    await source.click()
    await page.locator('.VPSidebar a[href*="courses/02/07"]').first().waitFor()
    await page.screenshot({ path: join(proof, 'node.png'), animations: 'disabled' })
    await page.locator('.DocSearch-Button').first().click()
    await page.locator('#localsearch-input').fill('并发预算')
    await page.locator('a.result[href*="courses/02/05"]').first().click()
    await article.getByRole('heading', { level: 1, name: /02.05/ }).waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    let charts = 0
    for (let n = 1; n <= 11; n++) {
      const lesson = String(n).padStart(2, '0')
      await page.goto(site + 'courses/02/' + lesson + '.html')
      await article.locator('h1').waitFor()
      assert.ok((await article.innerText()).includes('02.' + lesson))
      await checkLesson('02.' + lesson)
      assert.ok(
        (await page.locator('.read-mark').innerText()).includes(
          'pnpm learn 02.' + lesson + ' read',
        ),
      )
      for (const chart of await article.locator('.diagram img').all()) {
        charts++
        assert.ok((await chart.getAttribute('src'))?.startsWith('data:image/svg+xml;base64,'))
        assert.ok(
          await chart.evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0),
        )
      }
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        '02.' + lesson + ' 页面溢出',
      )
    }
    assert.ok(charts >= 8, '应能离线读到八张架构图与时序图')
    await page.goto(site + 'guide/node.html')
    assert.match(await article.innerText(), /pnpm practice:node 03-cancel/)
    await article.locator('details summary').last().click()
    assert.match(await article.locator('details[open]').innerText(), /保留第一份失败/)
    await article.getByRole('link', { name: '第二阶段评分表' }).click()
    await article.getByRole('heading', { level: 1, name: /第二阶段考核/ }).waitFor()
    assert.match(await article.innerText(), /pnpm assess:node/)
    await article.locator('details summary').nth(2).click()
    assert.match(await article.locator('details[open]').innerText(), /8 字节/)
    for (const id of ids.slice(23)) {
      const path = 'courses/' + id.replace('.', '/') + '.html'
      await page.goto(site + path)
      await checkLesson(id)
      assert.ok(
        (await page.locator('.read-mark').innerText()).includes('pnpm learn ' + id + ' read'),
      )
      const next = ids[ids.indexOf(id) + 1]
      const link = base + (next ? 'courses/' + next.replace('.', '/') : 'roadmap/05') + '.html'
      assert.equal(
        await article
          .locator('a')
          .last()
          .evaluate((a) => (a as HTMLAnchorElement).href),
        origin + link,
        id,
      )
      if (id === '04.05') await page.screenshot({ path: join(proof, 'nest-mobile.png') })
    }
    for (const [last, first] of [
      ['01/12', '02/01'],
      ['02/11', '03/01'],
      ['03/08', '04/01'],
      ['04/10', '03/09'],
    ] as const) {
      await page.goto(site + 'courses/' + last + '.html')
      await page.locator('.VPDocFooter a.next').click()
      await page.waitForURL(site + 'courses/' + first + '.html')
      await page.reload()
      assert.ok((await article.locator('h1').innerText()).includes(first.replace('/', '.')))
    }
    for (const [title, term, path, width] of [
      ['TypeScript 进阶与元编程', 'Reflect 元数据', '03/07', 1360],
      ['NestJS 基础开发', 'Standard Schema', '04/05', 390],
    ] as const) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(site, { waitUntil: 'networkidle' })
      await page.locator('a.trail', { hasText: title }).click()
      await article
        .getByRole('link', { name: new RegExp(path.replace('/', '.') + ' ') })
        .first()
        .click()
      await page.waitForURL(site + 'courses/' + path + '.html')
      await page.locator('.DocSearch-Button').first().click()
      await page.locator('#localsearch-input').fill(term)
      const hit = page.locator('a.result[href*="courses/' + path + '"]').first()
      await hit.waitFor()
      assert.ok((await hit.getAttribute('href'))?.startsWith(base))
      await hit.click()
      await article.getByRole('heading', { level: 1, name: new RegExp(term) }).waitFor()
      if (width === 1360) await page.screenshot({ path: join(proof, 'metadata.png') })
    }
    for (const phase of ['03', '04']) {
      await page.goto(site + 'assessments/phase-' + phase + '.html')
      assert.equal(await article.locator('details').count(), 5)
      await article.locator('details summary').last().click()
      assert.match(await article.locator('details[open]').innerText(), /pnpm typecheck/)
    }
    assert.deepEqual(errors, [])
    writeFileSync(
      join(proof, 'verified.json'),
      JSON.stringify(
        {
          timestamp: new Date(),
          base,
          phase02Diagrams: charts,
          screens: [
            'desktop',
            'mobile',
            'first-request',
            'lesson',
            'node',
            'nest-mobile',
            'metadata',
          ],
          tested: [
            'first request, offline and restart, JavaScript primer round trip',
            '42 mobile lessons with separate explanations and exercise hints',
            'mobile round trips between lessons and request, scheduling and streaming examples',
            'review by scenario, hidden reasoning and return to source lesson',
            'site links, icon and static progress',
            '200/400/404',
            'mobile navigation',
            'Mermaid',
            'hint',
            '17 milestones',
            '03 and 04 search, footer order through 03.09 and 05 outline, reloads, rubrics',
            'search',
            'code inclusion',
            'local learning and optional sync',
            'self-assessment rubric',
            'phase 02 navigation, search, 11 mobile lessons, hints, practice and assessment',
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
