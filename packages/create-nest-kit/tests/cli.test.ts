import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { assemble, fillSlot } from '../src/assemble.ts'
import { choices, makePlan } from '../src/plan.ts'

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url))

void test('队列需要 Redis，重复和顺序不改变生成计划', async () => {
  assert.throws(() => makePlan('books', 'minimal', ['bullmq']), /--redis/)
  const plan = makePlan('books', 'minimal', ['bullmq', 'redis', 'redis'])
  assert.deepEqual(plan.extras, ['redis', 'bullmq'])
  const files = await assemble(plan)
  assert.ok(files.has('src/jobs.module.ts'))
  assert.match(files.get('src/features.ts') ?? '', /CacheModule, JobsModule/)
})

void test('模板标记缺失或重复时，在写文件之前报告问题', () => {
  const slot = '/* @modules */'
  assert.equal(fillSlot('[' + slot + ']', slot, 'CacheModule'), '[CacheModule]')
  assert.throws(() => fillSlot('[]', slot, 'CacheModule'), /@modules/)
  assert.throws(() => fillSlot(slot + slot, slot, ''), /@modules/)
})

void test('交互和参数结果相同，拒绝冲突或取消时保留已有目录', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'kit test '))
  const run = (args: string[], input = '') =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd,
      input,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 8000,
    })
  const preview = run(['books', '--redis', '--plan'])
  assert.equal(preview.status, 0)
  const ask = run(['--plan'], 'books\nminimal\nredis\ny\n')
  assert.equal(ask.status, 0)
  assert.ok(ask.stdout.trim().endsWith(preview.stdout.trim()))
  assert.equal(run([], 'books\nminimal\n\nn\n').status, 130)
  assert.equal(run([], 'books\nminimal\n').status, 130)
  const duplicate = run(['--plan'], 'books\nminimal\nredis redis\ny\n')
  assert.equal(duplicate.status, 0)
  assert.ok(duplicate.stdout.trim().endsWith(preview.stdout.trim()))
  for (const args of [
    ['bad', '--bullmq'],
    ['../bad'],
    ['bad', '--unknown'],
    ['bad', '--preset', 'other'],
  ]) {
    assert.equal(run(args).status, 1)
  }
  assert.deepEqual(await readdir(cwd), [])
  await mkdir(join(cwd, 'empty'))
  assert.equal(run(['empty']).status, 1)
  assert.deepEqual(await readdir(join(cwd, 'empty')), [])
  assert.equal(run(['books']).status, 0)
  const note = join(cwd, 'books', 'mine.txt')
  await writeFile(note, '保留')
  assert.equal(run(['books']).status, 1)
  assert.equal(await readFile(note, 'utf8'), '保留')
})

void test('两个预设的 24 种有效组合，选什么才带什么', async () => {
  let groups: string[][] = [[]]
  for (const item of choices) {
    const withItem = groups.map((group) => [...group, item])
    groups = groups.concat(withItem)
  }
  assert.equal(groups.length, 16)
  let count = 0
  for (const preset of ['minimal', 'standard']) {
    for (const flags of groups) {
      if (flags.includes('bullmq') && !flags.includes('redis')) {
        assert.throws(() => makePlan('books', preset, flags), /--redis/)
        continue
      }
      const files = await assemble(makePlan('books', preset, flags))
      const all = [...files.values()].join('\n').toLowerCase()
      const config = files.get('src/features.ts') ?? ''
      assert.doesNotMatch(all, /workhub|@setup|@imports|@modules|tiny-service/)
      assert.equal(all.includes('prisma'), preset === 'standard')
      assert.equal(all.includes('database_url'), preset === 'standard')
      assert.equal(files.has('prisma/schema.prisma'), preset === 'standard')
      assert.equal(config.includes('NotesModule'), preset === 'standard')
      assert.equal(all.includes('redis'), flags.includes('redis'))
      assert.equal(config.includes('CacheModule'), flags.includes('redis'))
      assert.equal(all.includes('bullmq'), flags.includes('bullmq'))
      assert.equal(config.includes('JobsModule'), flags.includes('bullmq'))
      assert.equal(all.includes('swagger'), flags.includes('openapi'))
      assert.equal(config.includes('docs(app)'), flags.includes('openapi'))
      assert.equal(files.has('Dockerfile'), flags.includes('docker'))
      assert.equal(all.includes('docker'), flags.includes('docker'))
      assert.ok(files.has('.gitignore'))
      assert.ok(files.has('.env.example'))
      count++
    }
  }
  assert.equal(count, 24)
})
