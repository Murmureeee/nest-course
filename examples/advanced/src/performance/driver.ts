import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'

import { z } from 'zod'

const Summary = z.object({
  total: z.number(),
  perSecond: z.number(),
  p95: z.number(),
  failed: z.number(),
  passed: z.number(),
})

export async function k6(file: URL, url: string, tenantId: string, token: string) {
  const script = await readFile(file)
  const child = spawn(
    'docker',
    [
      'run',
      '--rm',
      '-i',
      '-e',
      'COURSE_URL',
      '-e',
      'COURSE_TENANT',
      '-e',
      'COURSE_TOKEN',
      '-e',
      'COURSE_EXPECTED',
      '-e',
      'COURSE_EXPECTED_TENANT',
      'grafana/k6:1.3.0',
      'run',
      '--quiet',
      '-',
    ],
    {
      env: {
        ...process.env,
        COURSE_URL: url.replace('127.0.0.1', 'host.docker.internal'),
        COURSE_TENANT: tenantId,
        COURSE_TOKEN: token,
        COURSE_EXPECTED_TENANT: process.argv.includes('--wrong-tenant') ? 'other' : tenantId,
        COURSE_EXPECTED: process.argv.includes('--wrong-count') ? '21' : '20',
      },
      stdio: ['pipe', 'pipe', 'inherit'],
      timeout: 90000,
    },
  )
  let json = ''
  child.stdout.on('data', (chunk: Buffer) => {
    json += chunk.toString()
  })
  child.stdin.end(script)
  const code: unknown = (await once(child, 'close'))[0]
  if (
    code !== 0 &&
    json &&
    (process.argv.includes('--wrong-count') || process.argv.includes('--wrong-tenant'))
  ) {
    const result = Summary.parse(JSON.parse(json))
    console.log('错误率', result.failed, '内容检查通过率', result.passed)
    if (result.failed !== 0 || result.passed !== 0) throw new Error('请先核对 HTTP 和内容检查结果')
    if (process.argv.includes('--wrong-tenant')) throw new Error('公司和测试预期不符')
    throw new Error('接口返回 20 张，不满足故意写错的 21 张')
  }
  if (code !== 0)
    throw new Error('请确认 Docker Desktop 能访问宿主机，并检查上面的 k6 错误。' + json)
  return Summary.parse(JSON.parse(json))
}
