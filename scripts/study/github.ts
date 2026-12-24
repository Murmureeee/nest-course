import { run } from './process.ts'

export function gh(args: string[], input?: unknown) {
  const result = run(
    'gh',
    args,
    process.cwd(),
    input === undefined ? undefined : JSON.stringify(input),
  )
  if (result.status !== 0)
    throw new Error(
      'GitHub 操作失败。请检查 gh auth status、仓库及相应权限。' + result.stderr.trim().slice(-400),
    )
  return result.stdout.trim()
}
export function api<T>(route: string, body?: unknown, method = 'POST'): T {
  const output = gh(
    [
      'api',
      '--hostname',
      'github.com',
      route,
      ...(body === undefined ? [] : ['--method', method, '--input', '-']),
    ],
    body,
  )
  return JSON.parse(output || 'null') as T
}
export function pages<T>(path: string): T[] {
  const output = gh([
    'api',
    '--hostname',
    'github.com',
    path + (path.includes('?') ? '&' : '?') + 'per_page=100',
    '--paginate',
    '--slurp',
  ])
  return (JSON.parse(output) as T[][]).flat()
}
export function graphql<T>(query: string, variables: Record<string, unknown>): T {
  const reply = api<{ data: T; errors?: unknown }>('graphql', { query, variables })
  if (reply.errors || !reply.data) throw new Error('GitHub 看板操作失败，请核对 project 权限')
  return reply.data
}
