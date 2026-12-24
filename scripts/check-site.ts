import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

import { withServer } from '../examples/http/listen.ts'
import { checkOutput } from './audit.ts'
import { openBrowser } from './browser.ts'
import { bookmarks, lessons, stages, route, phases } from './chapters.ts'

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
const checkedPages = checkOutput(root, base)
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
    const article = page.locator('.vp-doc')
    const sidebar = page.locator('.VPSidebar')
    const firstAction = article.locator('.start-actions a').first()
    const resolvedLink = (link: Element) => (link as HTMLAnchorElement).href
    const firstUrl = site + lessons[0]!.link.slice(1) + '.html'
    async function checkStart() {
      await article.getByRole('heading', { name: '开始学习', level: 1 }).waitFor()
      const entry = sidebar.locator('.group').first()
      assert.deepEqual(await entry.locator('a').allTextContents(), ['开始学习', '环境准备'])
      assert.equal(await entry.locator('.is-active a').getAttribute('href'), base)
      assert.equal(await article.locator('table, .bench, pre').count(), 0)
      assert.ok((await article.locator('ol li').count()) > 0)
      const intro = await article.innerText()
      assert.doesNotMatch(intro, /pnpm|node -v|已安装依赖|VS Code|package\.json/i)
      assert.match(intro, /适合谁[\s\S]*基础/)
      assert.match(intro, /已开放[\s\S]*工单收件箱[\s\S]*规划[\s\S]*脚手架/)
      assert.match(intro, /预测[\s\S]*合上示例/)
      assert.equal(
        await article.getByRole('link', { name: '毕业项目' }).evaluate(resolvedLink),
        site + 'roadmap/graduation.html',
      )
      assert.equal(await firstAction.evaluate(resolvedLink), site + 'guide/')
      assert.ok(
        await firstAction.evaluate((a) => a.getBoundingClientRect().bottom <= innerHeight),
        '首屏需要能开始准备环境',
      )
      assert.equal(
        await article.getByRole('link', { name: /进入第一课/ }).evaluate(resolvedLink),
        firstUrl,
      )
      assert.equal(
        await article.getByRole('link', { name: '学习路线' }).evaluate(resolvedLink),
        site + 'roadmap/',
      )
    }
    async function checkLearningDirectory() {
      const repository = article.getByRole('link', { name: '个人学习仓库', exact: true })
      assert.equal(await repository.evaluate((a) => a.getClientRects().length), 1, '仓库入口换行')
      await repository.click()
      await page.waitForURL(site + 'guide/#repository')
      const workspace = article.getByRole('link', { name: '打开已有目录' })
      assert.equal(await workspace.evaluate(resolvedLink), site + 'guide/#workspace')
      const instructions = article.locator('details').filter({ hasText: '第一次创建' })
      await instructions.locator('summary').click()
      assert.match(
        await instructions.innerText(),
        /git clone[\s\S]*gh auth status[\s\S]*pnpm student:init --cloud[\s\S]*nest-course-study/,
      )
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await instructions.getByRole('link', { name: '仓库检查与迁移' }).click()
      await page.waitForURL(site + 'guide/study.html#' + encodeURIComponent('选择个人私有仓库'))
      await article.getByRole('link', { name: '打开个人目录' }).click()
      await page.waitForURL(site + 'guide/#workspace')
      await article.getByRole('link', { name: '获取官方新课' }).click()
      await page.waitForURL(site + 'guide/study.html#' + encodeURIComponent('获取官方新课'))
      assert.match(await article.locator('#获取官方新课 + p').innerText(), /pnpm student:update/)
      await page.goto(site, { waitUntil: 'networkidle' })
    }
    async function checkSubtitle() {
      const sub = article.locator('h1 + p')
      assert.equal(await sub.locator('strong:only-child').count(), 1)
      assert.equal(await article.locator('h1 + p + hr').count(), 0)
      assert.ok(
        await sub.evaluate((el) => {
          const title = el.previousElementSibling!
          const css = getComputedStyle(el)
          const text = getComputedStyle(el.firstElementChild!)
          return (
            el.getBoundingClientRect().top > title.getBoundingClientRect().bottom &&
            parseFloat(css.fontSize) < parseFloat(getComputedStyle(title).fontSize) &&
            css.borderLeftStyle === 'solid' &&
            css.borderLeftWidth === '3px' &&
            css.paddingLeft === '12px' &&
            text.fontSize === '19px' &&
            Number(text.fontWeight) >= 600
          )
        }),
        page.url() + ' 副标题应带左侧竖线、加粗且小于主标题',
      )
    }
    async function startLesson() {
      await checkStart()
      await firstAction.click()
      await page.waitForURL(site + 'guide/')
      await article.getByRole('heading', { level: 1, name: '环境准备' }).waitFor()
      assert.equal(await sidebar.locator('.is-active a').textContent(), '环境准备')
      assert.match(
        await article.innerText(),
        /pnpm install --frozen-lockfile[\s\S]*pnpm student:doctor[\s\S]*已安装依赖[\s\S]*node learning\/hello.mjs/,
      )
      const local = article.getByRole('link', { name: '下载课程压缩包' })
      assert.match(await local.evaluate(resolvedLink), /main[.]zip$/)
      assert.equal(
        await article.getByRole('link', { name: '创建或取回个人学习仓库' }).evaluate(resolvedLink),
        site + 'guide/#repository',
      )
      assert.match(await article.innerText(), /无需 GitHub 账号/)
      assert.equal(await article.locator('details[open]').count(), 0)
      await article.getByRole('link', { name: '打开解压后的课程目录' }).click()
      await page.waitForURL(site + 'guide/#workspace')
      assert.equal(await firstAction.evaluate(resolvedLink), firstUrl)
      assert.equal(await page.locator('.VPDocFooter a.next').count(), 0)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await firstAction.click()
      await page.waitForURL(firstUrl)
      await article.getByRole('heading', { level: 1, name: /01\.01 HTTP 响应/ }).waitFor()
      assert.equal(await page.locator('.VPDocFooter a.prev').getAttribute('href'), base + 'guide/')
    }
    await checkStart()
    const icon = await page.locator('link[rel="icon"]').getAttribute('href')
    assert.equal(icon, base + 'nest-lab.svg')
    assert.equal((await page.request.get(origin + icon)).status(), 200)
    await page.screenshot({ path: join(proof, 'desktop.png') })
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({
      path: join(proof, 'mobile.png'),
      fullPage: true,
      animations: 'disabled',
    })
    await startLesson()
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
    await article.getByRole('link', { name: '第一课的客户端' }).click()
    await page.waitForURL(site + 'courses/01/01.html#client')
    await article.locator('#client').waitFor()
    // 用真实行高判断是否换行。缩小字号或裁掉后半句都不能替代短标题。
    async function checkMenu() {
      const groups = sidebar.locator('.group')
      assert.equal(await groups.nth(1).locator('h2').innerText(), '01　' + stages[0]!.title)
      assert.equal(await sidebar.getByText('入门', { exact: true }).count(), 0)
      for (const label of ['学习指南', '基础补读', '实验与实战']) {
        const group = groups.filter({
          has: page.getByRole('heading', { name: label, exact: true }),
        })
        assert.ok((await group.locator('a').count()) > 0)
        assert.equal(await group.locator('.level-0.collapsed').count(), 1)
      }
      for (const group of await groups.all()) {
        const collapsed = await group.locator('.level-0.collapsed').count()
        const heading = group.locator('h2')
        if (collapsed) await heading.click()
        const links = group.locator('.text')
        await links.last().waitFor()
        const crowded = await links.evaluateAll((nodes) =>
          nodes
            .filter((el) => {
              const css = getComputedStyle(el)
              const lines =
                (el.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom)) /
                parseFloat(css.lineHeight)
              return (
                lines > 1.1 ||
                el.scrollWidth > el.clientWidth ||
                parseFloat(css.fontSize) < 14 ||
                css.textOverflow === 'ellipsis'
              )
            })
            .map((el) => el.textContent),
        )
        assert.deepEqual(crowded, [], '目录拥挤')
        if (collapsed) await heading.click()
      }
    }
    let charts = 0
    const walks: Record<string, string[]> = {}
    for (const width of [1360, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(site, { waitUntil: 'networkidle' })
      const visited: string[] = []
      walks[width] = visited
      await checkLearningDirectory()
      await startLesson()
      for (const [index, row] of lessons.entries()) {
        const expected = origin + base + row.link.slice(1) + '.html'
        await page.waitForURL(expected)
        await article.getByRole('heading', { level: 1, name: row.id + ' ' + row.heading }).waitFor()
        const heading = article.locator('h1')
        const sub = article.locator('h1 + p')
        assert.doesNotMatch(await heading.innerText(), /·/)
        assert.equal(await sub.innerText(), row.subtitle, row.id)
        await checkSubtitle()
        if (index === 0) {
          await page.screenshot({
            path: join(proof, 'first-' + width + '.png'),
            animations: 'disabled',
          })
          assert.equal(
            await heading.locator('[id="_01-01-http-响应-·-用户不存在还是服务停了"]').count(),
            1,
          )
        }
        if (row.path === '01/07') {
          for (const [label, status] of [
            ['查无此人', '404'],
            ['非法页码', '400'],
            ['翻到第二页', '200'],
            ['读取用户', '200'],
          ] as const) {
            await page.getByRole('button', { name: label, exact: true }).click()
            assert.ok((await page.locator('.bench-out').innerText()).includes(status))
          }
        }
        visited.push(row.id)
        const active = sidebar.locator('.is-active a')
        await sidebar
          .locator('.is-active a[href$="' + row.link + '.html"]')
          .waitFor({ state: 'attached' })
        assert.equal(await active.textContent(), row.id + ' ' + row.shortTitle)
        assert.equal(
          await sidebar.locator('.level-0.collapsible:not(.collapsed)').count(),
          1,
          row.id + ' 应只展开当前章节',
        )
        if (index === 0) {
          if (width === 390) await page.getByRole('button', { name: '课程目录' }).click()
          await sidebar.screenshot({
            path: join(proof, 'menu-' + width + '.png'),
            animations: 'disabled',
          })
          await checkMenu()
          if (width === 390) await page.keyboard.press('Escape')
        }
        if (row.path === '03/start') {
          const diagram = article.locator('.diagram')
          const open = diagram.getByRole('button', { name: /放大图示/ })
          await diagram.screenshot({
            path: join(proof, 'ts-' + width + '.png'),
            animations: 'disabled',
          })
          await open.click()
          const dialog = diagram.getByRole('dialog')
          await dialog.waitFor()
          assert.ok(
            (await dialog.locator('img').evaluate((el) => el.clientWidth)) >
              (await open.locator('img').evaluate((el) => el.clientWidth)),
          )
          if (width === 390) await dialog.getByRole('button', { name: '关闭' }).click()
          else await page.keyboard.press('Escape')
          await dialog.waitFor({ state: 'hidden' })
          assert.ok(await open.evaluate((el) => el === document.activeElement))
        }
        if (row.path === '04/08') {
          const chart = article.getByRole('region', { name: '书目请求与拦截器的计时范围' })
          for (const [choice, status, trace] of [
            ['创建成功', '201', 'middleware guard start controller value end'],
            ['缺书名', '422', 'middleware guard start invalid error end filter'],
            ['无权限', '403', 'middleware guard filter'],
          ] as const) {
            await chart.getByRole('button', { name: choice, exact: true }).click()
            assert.equal(await chart.locator('strong').innerText(), status)
            assert.equal((await chart.locator('code').allInnerTexts()).join(' '), trace)
            await chart.screenshot({ path: join(proof, 'trace-' + width + '-' + status + '.png') })
          }
        }
        assert.match(
          await page.locator('.read-mark').innerText(),
          new RegExp('pnpm learn ' + row.command + ' read'),
        )
        if (index > 0)
          assert.equal(
            await page.locator('.VPDocFooter a.prev').getAttribute('href'),
            base + lessons[index - 1]!.link.slice(1) + '.html',
          )
        if (row.id === '04.05' && width === 390)
          await page.screenshot({ path: join(proof, 'nest-mobile.png') })
        if (width === 390) {
          const code = article.locator('pre code').first()
          if (await code.count())
            assert.equal(
              await code.evaluate((el) => getComputedStyle(el).fontVariantLigatures),
              'none',
              row.id,
            )
          const toggles = article.locator('details summary')
          const count = await toggles.count()
          for (const i of new Set(count ? [0, count - 1] : [])) {
            assert.equal(await article.locator('details[open]').count(), 0, row.id)
            const toggle = toggles.nth(i)
            await toggle.click()
            const opened = article.locator('details[open]')
            assert.ok(await opened.isVisible(), row.id)
            assert.ok((await opened.innerText()).length > (await toggle.innerText()).length, row.id)
            await toggle.click()
          }
          for (const chart of await article.locator('.diagram .drawing img').all()) {
            const caption = await chart.getAttribute('alt')
            assert.ok(caption && caption !== '课程流程图', row.id)
            assert.equal(await chart.locator('../..').locator('figcaption').textContent(), caption)
            if (await chart.isVisible())
              assert.ok(
                await chart.evaluate(
                  (el) =>
                    el instanceof HTMLImageElement &&
                    el.clientWidth <= el.parentElement!.clientWidth &&
                    el.clientWidth / el.naturalWidth >= 0.85,
                ),
                row.id + ' 图示过小或溢出',
              )
            charts++
            assert.ok((await chart.getAttribute('src'))?.startsWith('data:image/svg+xml;base64,'))
            assert.ok(
              await chart.evaluate((el) => el instanceof HTMLImageElement && el.naturalWidth > 0),
            )
          }
        }
        assert.ok(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          row.id + ' 页面溢出',
        )
        const next = page.locator('.VPDocFooter a.next')
        const target = route[index + 1]
        assert.equal(
          await next.getAttribute('href'),
          base + (target?.link ?? '/roadmap/graduation').slice(1) + '.html',
          row.id,
        )
        if (!target?.path) assert.match(await next.innerText(), /大纲/)
        else
          assert.ok((await next.innerText()).endsWith(target.id + ' ' + target.shortTitle), row.id)
        await next.click()
      }
      const plan = route[lessons.length]
      await page.waitForURL(site + (plan?.link ?? '/roadmap/graduation').slice(1) + '.html')
      await article
        .getByRole('heading', {
          level: 1,
          name: plan ? new RegExp('^' + plan.id.slice(0, 2) + ' ') : /毕业/,
        })
        .waitFor()
      assert.match(await article.innerText(), /规划|未开放|毕业实践/)
      assert.equal(await page.locator('.read-mark').count(), 0)
      for (const [old, path] of Object.entries(bookmarks)) {
        const section = width === 390 ? '独立练习' : '自测与验收'
        const suffix = '.html?from=bookmark#' + encodeURIComponent(section)
        await page.goto(site + 'courses/' + old.replace('.', '/') + suffix)
        await page.waitForURL(site + 'courses/' + path + suffix)
        await page.reload()
        assert.equal(await article.locator('#' + section).count(), 1)
        const row = lessons.find((l) => l.storage === old)!
        assert.ok(
          (await article.locator('h1').innerText()).startsWith(row.id + ' ' + row.heading),
          old,
        )
      }
    }
    for (const [lesson, entry, guide, code, back, destination] of [
      [
        '01/08',
        '从字节中取出姓名',
        'http#body',
        'Buffer.concat(parts)',
        '返回「正文校验」换正文做实验',
        'practice',
      ],
      [
        '01/09',
        '哪一行改变了名单',
        'http#save',
        'users.push',
        '返回「创建资源」同时提交两次',
        'parallel',
      ],
      [
        '01/10',
        '一份名单能用多久',
        'http#instance',
        'createUserServer',
        '返回「测试隔离」检查两个实例',
        'isolation',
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
      assert.equal(await page.locator('.VPDocFooter a.next, .VPDocFooter a.prev').count(), 0)
      for (const name of await article.locator('h2,h3').allTextContents())
        assert.doesNotMatch(name, /^(?:COURSE-|[0-9]{2}[.][0-9]{2})/)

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
    assert.equal(await page.locator('.vp-doc tbody tr').count(), stages.length + 1)
    await page.locator('.diagram img').first().waitFor()
    await page.locator('.DocSearch-Button').first().click()
    await page.locator('#localsearch-input').fill('工单收件箱')
    const result = page.locator('a.result').first()
    await result.waitFor()
    assert.ok((await result.getAttribute('href'))?.startsWith(base))
    await page.keyboard.press('Escape')
    await page.goto(site, { waitUntil: 'networkidle' })
    await article.getByRole('link', { name: /进入第一课/ }).click()
    await page.waitForURL(firstUrl)
    await sidebar.getByRole('link', { name: '环境准备' }).click()
    await page.waitForURL(site + 'guide/')
    await sidebar.getByRole('link', { name: '开始学习' }).click()
    await page.waitForURL(site)
    await page.goto(site + 'courses/01/05.html', { waitUntil: 'networkidle' })
    assert.match(await page.locator('.vp-doc').innerText(), /createServer/)
    await page.screenshot({ path: join(proof, 'lesson.png') })
    await page.goto(site + 'guide/practice.html', { waitUntil: 'networkidle' })
    assert.match(await article.innerText(), /从示例到练习/)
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
    await page.goto(site + 'guide/practice.html', { waitUntil: 'networkidle' })
    await article.getByRole('link', { name: '学习仓库与同步' }).click()
    await article.getByText('pnpm student:sync', { exact: false }).first().waitFor()
    await page.goto(site + 'assessments/phase-01.html', { waitUntil: 'networkidle' })
    assert.match(await article.innerText(), /pnpm assess/)
    await article.locator('details summary', { hasText: '每题同时检查机制和反例' }).click()
    assert.match(await article.locator('details[open]').innerText(), /res.ok/)
    await page.goto(site, { waitUntil: 'networkidle' })
    async function selectStage(title: string) {
      await article.getByRole('link', { name: '学习路线', exact: true }).click()
      await page.waitForURL(site + 'roadmap/')
      await article.locator('tbody').getByRole('link', { name: title }).click()
    }
    await selectStage('Node.js 核心原理')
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
    await page.goto(site + 'guide/node.html')
    assert.match(await article.innerText(), /pnpm practice:node 03-cancel/)
    await article.locator('details summary').last().click()
    assert.match(await article.locator('details[open]').innerText(), /保留第一份失败/)
    await article.getByRole('link', { name: '第二阶段评分表' }).click()
    await article.getByRole('heading', { level: 1, name: /第二阶段考核/ }).waitFor()
    assert.match(await article.innerText(), /pnpm assess:node/)
    await article.locator('details summary').nth(2).click()
    assert.match(await article.locator('details[open]').innerText(), /8 字节/)
    for (const [title, term, path, width, label] of [
      ['后端开发基础', '还是服务停了', '01/01', 390, '01.01'],
      ['TypeScript 从零开始', '第一个 TS 程序', '03/start', 390, '03.01'],
      ['TypeScript 从零开始', '工厂与依赖注入', '03/factory', 390, '03.12'],
      ['TypeScript 从零开始', '装饰器', '03/decorators', 1360, '03.13'],
      ['TypeScript 从零开始', 'Reflect 元数据', '03/metadata', 1360, '03.14'],
      ['NestJS 基础开发', 'Standard Schema', '04/05', 390, '04.05'],
      ['NestJS 核心源码', 'Mini IoC', '05/01', 390, '05.01'],
    ] as const) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(site, { waitUntil: 'networkidle' })
      await selectStage(title)
      await article
        .getByRole('link', { name: new RegExp(label + ' ') })
        .first()
        .click()
      await page.waitForURL(site + 'courses/' + path + '.html')
      await page.locator('.DocSearch-Button').first().click()
      await page.locator('#localsearch-input').fill(term)
      const hit = page.locator('a.result[href*="courses/' + path + '"]').first()
      await hit.waitFor()
      for (const old of Object.keys(bookmarks)) {
        assert.equal(
          await page
            .locator('a.result[href*="courses/' + old.replace('.', '/') + '.html"]')
            .count(),
          0,
        )
      }
      assert.ok((await hit.getAttribute('href'))?.startsWith(base))
      await hit.click()
      await article.getByRole('heading', { level: 1, name: new RegExp(label) }).waitFor()
      assert.match(
        (await article.locator('h1, h1 + p').allInnerTexts()).join(' '),
        new RegExp(term),
      )
      if (path === '03/metadata') await page.screenshot({ path: join(proof, 'metadata.png') })
    }
    for (const { id: phase } of phases) {
      await page.goto(site + 'assessments/phase-' + phase + '.html')
      await checkSubtitle()
      assert.ok((await article.locator('details').count()) >= 5)
      await article.locator('details summary').last().click()
      assert.ok(await article.locator('details[open]').isVisible())
      assert.match(await article.innerText(), /pnpm typecheck/)
    }
    assert.deepEqual(errors, [])
    writeFileSync(
      join(proof, 'verified.json'),
      JSON.stringify(
        {
          timestamp: new Date(),
          base,
          checkedPages,
          walks,
          diagrams: charts,
          screens: [
            'desktop',
            'mobile',
            'first-request',
            'first-1360',
            'first-390',
            'menu-1360',
            'menu-390',
            'ts-1360',
            'ts-390',
            'trace-390-422',
            'lesson',
            'node',
            'nest-mobile',
            'metadata',
          ],
          tested: [
            '课程导读区分当前实战与毕业规划，下一页验证环境，另测直达第一课',
            '课文和自评页的竖线副标题、问题搜索、补读目录与回程',
            'first request, offline and restart, JavaScript primer round trip',
            'desktop and mobile walks from home through all open lessons to outline',
            'mobile round trips between lessons and request, scheduling and streaming examples',
            'review by scenario, hidden reasoning and return to source lesson',
            'site links, icon and static progress',
            '200/400/404',
            'mobile navigation',
            'Mermaid 图注、离线缩放、键盘和触摸关闭',
            '当前章节、目录分组、行高与短标题',
            '书目请求 201、422、403 三条执行路径',
            'hint',
            'roadmap and graduation',
            'search, legacy links, reloads and rubrics',
            'code inclusion',
            '本机练习、个人学习仓库、获取新课和可选同步',
            'self-assessment rubric',
            'phase 02 navigation, search, hints, practice and assessment',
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
