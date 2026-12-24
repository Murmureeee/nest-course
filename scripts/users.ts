import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

import { compile } from '../labs/compile.ts'

const [, , mode, ...args] = process.argv
if (mode !== 'practice' && mode !== 'assess') throw new Error('请选择 practice 或 assess')
if (existsSync('apps/api/tsconfig.json')) compile('apps/api')
const result = spawnSync(
  process.execPath,
  ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.nest-' + mode + '.ts', ...args],
  { stdio: 'inherit' },
)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
