import { spawnSync } from 'node:child_process'
import { writeSync } from 'node:fs'
import { setImmediate as later } from 'node:timers/promises'

function mark(label: string) {
  writeSync(1, label + '\n')
}
async function write() {
  await later()
  mark('write')
  throw new Error('DEMO_WRITE_FAILED')
}
async function request(mode: string) {
  try {
    if (mode === 'forgot') void write() // 故意丢掉拒绝，只在隔离进程里运行
    else await write()
    mark('success')
  } catch {
    mark('caught')
  } finally {
    mark('cleanup')
  }
}
function probe(mode: string) {
  const result = spawnSync(
    process.execPath,
    ['--unhandled-rejections=strict', import.meta.filename, mode],
    { encoding: 'utf8', timeout: 5000, windowsHide: true },
  )
  if (result.error) throw result.error
  return {
    status: result.status,
    events: result.stdout.trim().split('\n'),
    unhandled: result.stderr.includes('DEMO_WRITE_FAILED'),
  }
}
const mode = process.argv[2]
if (mode === 'forgot' || mode === 'waited') await request(mode)
else console.log(JSON.stringify({ forgot: probe('forgot'), waited: probe('waited') }))
