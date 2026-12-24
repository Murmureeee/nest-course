import { spawnSync } from 'node:child_process'

export function run(program: 'git' | 'gh', args: string[], cwd: string, input?: string) {
  const result = spawnSync(program, args, {
    cwd,
    encoding: 'utf8',
    input,
    maxBuffer: 16 * 1024 * 1024,
    env: {
      ...process.env,
      GH_PROMPT_DISABLED: '1',
      GH_HOST: 'github.com',
      GIT_TERMINAL_PROMPT: '0',
      GH_NO_UPDATE_NOTIFIER: '1',
    },
  })
  if (result.error) throw new Error('请检查是否已安装 ' + program + '，本机学习可继续')
  return result
}
export function git(cwd: string, ...args: string[]) {
  return gitInput(cwd, undefined, ...args)
}
export function gitInput(cwd: string, input: string | undefined, ...args: string[]) {
  const result = run('git', args, cwd, input)
  if (result.status !== 0)
    throw new Error(
      'git ' + args[0] + ' 失败，请检查网络、权限或提交冲突。' + result.stderr.trim().slice(-500),
    )
  return result.stdout.trim()
}
