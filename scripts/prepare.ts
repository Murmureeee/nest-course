import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

if (existsSync('.git') && spawnSync('git', ['--version']).status === 0) {
  const result = spawnSync(process.execPath, ['node_modules/simple-git-hooks/cli.js'], {
    stdio: 'inherit',
  })
  process.exitCode = result.status ?? 1
}
