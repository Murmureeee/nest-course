import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { compile, run } from './compile.ts'

for (const [name, expected] of [
  ['input', 'syntax'],
  ['state', '交给Lin'],
  ['page', 'Mei'],
  ['codes', '409'],
  ['values', 'true undefined'],
] as const) {
  assert.ok(run(['examples/types/' + name + '.ts']).includes(expected))
}
run(['examples/types/container.ts'])
const shared = run(['examples/types/tree.ts'])
assert.equal(shared.match(/返回 时钟/g)?.length, 2)
assert.doesNotMatch(shared, /等待中的节点/)
const cycle = run(['examples/types/tree.ts', 'cycle'])
assert.match(cycle, /回到等待中的节点 报表 → 邮件 → 时钟 → 报表/)
const lines = run(['examples/types/factory.ts']).trim().split('\n')
assert.equal(lines.length, 2)
assert.equal(lines[0]?.trim(), lines[1]?.trim())
assert.ok(lines[0]?.includes('Lin 无记录'))
compile('examples/standard')
assert.match(
  run(['examples/standard/dist/modern.js']),
  /standard function method read[\s\S]*metadata undefined/,
)
compile('examples/meta')
assert.match(
  run(['examples/meta/dist/legacy.js']),
  /parameter read 0[\s\S]*legacy Meter read function/,
)
for (const file of ['readers', 'typed']) {
  const js = readFileSync('examples/meta/dist/' + file + '.js', 'utf8')
  console.log(
    file,
    js
      .split('\n')
      .filter(
        (line) =>
          line.includes('design:paramtypes') ||
          line.includes('log.js') ||
          line.includes('__param(0'),
      ),
  )
}
const startup = run(['examples/meta/dist/probe.js'])
for (const row of [
  'Value [ [class Log] ]',
  'Typed [ [Function: Function] ]',
  'Contract [ [Function: Object] ]',
  'Explicit [ [Function: Object] ]',
])
  assert.ok(startup.includes(row), row)
assert.equal(startup.match(/can't resolve dependencies/g)?.length, 2)
console.log('仅负例预期编译失败，下列组合不执行 JS')
const legacyDiagnostics = compile(
  'examples/meta',
  ['--noEmit', '--experimentalDecorators', 'false', '--emitDecoratorMetadata', 'false'],
  /TS1206/,
)
assert.match(legacyDiagnostics, /TS1241/)
compile('examples/standard', ['--noEmit', '--emitDecoratorMetadata'], /TS5052/)
