import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

export function run(args: string[], diagnostic?: RegExp) {
  const proc = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 30000 })
  if (proc.error) throw proc.error
  const text = proc.stdout + proc.stderr
  if (text) console.log(text.trimEnd())
  if (diagnostic) {
    assert.notEqual(proc.status, 0)
    assert.match(text, diagnostic)
  } else assert.equal(proc.status, 0, args.join(' '))
  return text
}
export function compile(folder: string, flags: string[] = [], diagnostic?: RegExp) {
  return run(
    ['node_modules/typescript/bin/tsc', '-p', folder, '--pretty', 'false', ...flags],
    diagnostic,
  )
}
