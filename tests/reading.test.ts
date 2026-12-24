import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

// 逐字取出教材中的独立小程序。docs 和 learning 同层，相对导入一致，不触碰学习档案。
function replay(page: string, name: string, ...args: string[]) {
  const source = readFileSync('docs/' + page + '.md', 'utf8').replaceAll('\r\n', '\n')
  const fence = '```'
  const language = name.endsWith('.ts') ? 'ts' : 'js'
  const marker = fence + language + ' [learning/' + name + ']\n'
  const program = source.split(marker)[1]?.split('\n' + fence)[0]
  if (!program) throw new Error(page + ' 缺少 ' + name + ' 的完整示范')
  const result = spawnSync(
    process.execPath,
    ['--input-type=' + (language === 'ts' ? 'module-typescript' : 'module'), '-', ...args],
    {
      cwd: 'docs',
      input: program,
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
    },
  )
  expect(result.status, result.error?.message ?? result.stderr).toBe(0)
  return result.stdout.trim().split(/\r?\n/)
}

it('开课准备先运行第一个文件，补读用新文件保留原来的实验', () => {
  expect(replay('guide/index', 'hello.mjs')).toEqual(['我在这里'])
  expect(replay('guide/basics', 'greet.mjs')).toEqual(['你好，Lin'])
})

it('从命令读取原样文字，缺少参数时走另一条分支', () => {
  expect(replay('courses/01/01', 'who.mjs', '007')).toEqual(['你好，007'])
  expect(replay('courses/01/01', 'who.mjs')).toEqual(['请提供名字'])
})

it('逐条筛选后翻页，追加记录只改变原名单', () => {
  expect(replay('guide/basics', 'list.mjs')).toEqual(['Lin', 'Mei', 'Ming', '2 Ming', '4 2 true'])
})

it('路径中的编号与页码分开，额外路径不会误中用户', () => {
  expect(replay('courses/01/07', 'one.mjs', '/users/2?page=1')).toEqual(['Mei'])
  expect(replay('courses/01/07', 'one.mjs', '/users/99')).toEqual(['查无此人'])
  expect(replay('courses/01/07', 'one.mjs', '/users/2/info')).toEqual(['没有这条路由'])
})

it('同一份分块输入依次过解析、校验和字段选择', () => {
  expect(replay('guide/http', 'letter.ts')).toEqual(['400', '422', '422', '{"name":"小林"}'])
})

it('同一实例写入后可读，重复和非法操作不增加人数，第二个实例独立', () => {
  expect(replay('guide/http', 'register.ts')).toEqual(['422 2', '201 3', '409 3', '3 小林', '2'])
})

it('一个回调式请求直到正文结束才交出 200 或 404', () => {
  expect(replay('courses/02/01', 'probe.ts')).toEqual(['发出', '已返回', '收到头', '读完', '200'])
  expect(replay('courses/02/01', 'probe.ts', '/missing')).toEqual([
    '发出',
    '已返回',
    '收到头',
    '读完',
    '404',
  ])
})

it('两次领取要在各自等待前确定位置，按原下标还原顺序', () => {
  expect(replay('guide/jobs', 'seats.ts')).toEqual(['领 0', '领 1', '完成 1', '完成 0', '甲乙'])
})

it('先观察到的错误可以晚于其他工作收尾再交给上层', () => {
  expect(replay('guide/jobs', 'finish.mjs')).toEqual([
    '先失败',
    '另一份完成',
    'fulfilled rejected',
    '确认已收尾',
  ])
})

it('一字节先抵达，完整、主动中断和源出错三条路径都释放源', () => {
  expect(replay('guide/stream', 'pipe.ts')).toEqual(['首块 A', 'AB true', '源关闭 true'])
  for (const mode of ['cancel', 'fail']) {
    expect(replay('guide/stream', 'pipe.ts', mode)).toEqual(['首块 A', 'A false', '源关闭 true'])
  }
})

it('分段时能继续执行，异步拒绝之后才清理', () => {
  expect(replay('courses/02/02', 'turn.mjs')).toEqual(['做第几段 1', '做第几段 2', '全部完成'])
  expect(replay('courses/02/04', 'save.mjs')).toEqual(['外层收到 没有写入', '收尾'])
})

it('取出一项任务时只启动被调用的那一次', () => {
  expect(replay('guide/jobs', 'first.ts')).toEqual(['已取出', '开始读', 'Mei'])
})

it('在首个完整字符之后切分能还原，中途切分会损坏', () => {
  expect(replay('courses/02/06', 'edges.mjs')).toEqual([
    '1 41 true',
    '2 41e7 false',
    '3 41e795 false',
  ])
})

it('第四阶段逐字重放 RxJS 完成与失败，两次都执行收尾', () => {
  expect(replay('courses/04/08', 'signals.mjs')).toEqual(['value 7', 'done', 'end', 'error', 'end'])
})
it('只缩窄静态返回类型不能隐藏内部字段', () => {
  expect(replay('courses/04/10', 'public.ts')).toEqual([
    '{"id":1,"title":"Node","owner":"internal-only"}',
  ])
})

it('用记录函数替换终端日志，业务值不变', () => {
  expect(replay('courses/03/factory', 'say.ts')).toEqual(['读到 1', 'Lin', 'Lin', '1'])
})

it('同一编号在新应用不可见', () => {
  expect(replay('courses/01/10', 'separate.ts')).toEqual(['200', '404'])
})

it('记录函数可以在第一次查询返回前又发起一次查询', () => {
  expect(replay('courses/03/factory', 'nested.ts')).toEqual(['查 1', '返回 1'])
  expect(replay('courses/03/factory', 'nested.ts', 'again')).toEqual([
    '查 1',
    '查 2',
    '返回 2',
    '返回 1',
  ])
})
