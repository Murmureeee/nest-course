import { execFileSync } from 'node:child_process'

import { expect, it } from 'vitest'

function run(name: string, ...args: string[]) {
  return execFileSync(process.execPath, ['labs/concepts/' + name + '.ts', ...args], {
    encoding: 'utf8',
    timeout: 10000,
    windowsHide: true,
  })
    .trim()
    .split(/\r?\n/)
}

it('共享对象和浅复制读到不同的名字，断言不改 JSON 的值', () => {
  const shared = run('language')
  expect(shared[0]).toContain("snapshot: 'Lin', current: 'Bo'")
  expect(run('language', '--copy')[0]).toContain("snapshot: 'Lin', current: 'Lin'")
  expect(shared).toHaveLength(1)
  expect(run('language', '--nested')).toEqual(['同一外层 false 同一 owner true', '原来的姓名 Bo'])
  expect(run('language', '--nested', '--copy-owner')).toEqual([
    '同一外层 false 同一 owner false',
    '原来的姓名 Lin',
  ])
  expect(run('language', '--assert')).toEqual(['断言后 number 42', '拒绝非字符串姓名'])
})

it('普通数组在工作线程和子进程中分别初始化', () => {
  const lines = run('runtime')
  expect(lines.map((line) => /count: (\d+)/.exec(line)?.[1])).toEqual(['1', '0', '0'])
  expect(run('runtime', '--send')[1]).toContain('count: 1')
  const processes = lines.map((line) => /pid: (\d+)/.exec(line)?.[1])
  expect(processes[0]).toBe(processes[1])
  expect(processes[0]).not.toBe(processes[2])
})

it('条件 GET 复用旧正文，版本变化后重新获取', () => {
  expect(run('network')).toEqual([
    '200 "v1" 正文字节 9 显示 待领取',
    '304 "v1" 正文字节 0 显示 待领取',
    '200 "v2" 正文字节 9 显示 处理中',
  ])
  expect(run('network', '--overwrite')[1]).toMatch(/^304 "v1" 正文字节 0 显示\s*$/)
  expect(run('network', '--plain')[1]).toBe('200 "v1" 正文字节 9 显示 待领取')
})

it('两个异步任务使用各自的请求对象，避免后者覆盖前者', () => {
  expect(run('design', '--shared')[1]).toContain("'Bo 的工单', 'Bo 的工单'")
  expect(run('design')[1]).toContain("'Lin 的工单', 'Bo 的工单'")
})

it('把姓名留在调用参数里，共享函数也能给出正确的两份日报', () => {
  const local = run('design', '--local')
  expect(local[0]).toBe('同一个函数 true')
  expect(local[1]).toContain("'Lin 的工单', 'Bo 的工单'")
})

it('同一个有效身份仍需校验成员、角色与资源', () => {
  expect(run('security')).toEqual([
    '缺令牌 401 缺少身份',
    '本人 200 可以领取',
    '只改工单 404 看不到这张工单',
    '只改公司 403 角色不足',
    '不是成员 403 非成员',
    '只改角色 403 角色不足',
    '恢复角色 200 可以领取',
  ])
})

it('同一个令牌提升角色以后仍要检查资源，移除成员资格就不能再领取', () => {
  expect(run('security', '--change').slice(5, 8)).toEqual([
    '只提升 Nova 角色 404 看不到这张工单',
    '换成 Nova 工单 200 可以领取',
    '移除 Nova 成员 403 非成员',
  ])
})
