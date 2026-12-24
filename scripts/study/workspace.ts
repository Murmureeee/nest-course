import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { api } from './github.ts'
import { git, run } from './process.ts'

const course = 'https://github.com/Murmureeee/nest-course.git'
const name = 'nest-course-study'
const marker = 'Personal workspace for Murmureeee/nest-course'
interface Repository {
  full_name: string
  private: boolean
  fork: boolean
  description: string
  archived: boolean
  owner: { login: string }
  node_id: string
  default_branch: string
}
function repository(create: boolean) {
  const { login } = api<{ login: string }>('user')
  const fullName = login + '/' + name
  const response = run(
    'gh',
    ['api', '--hostname', 'github.com', 'repos/' + fullName],
    process.cwd(),
  )
  let repo: Repository
  if (response.status === 0) repo = JSON.parse(response.stdout) as Repository
  else if (create && response.stderr.includes('HTTP 404'))
    repo = api<Repository>('user/repos', {
      name,
      description: marker,
      private: true,
      has_issues: true,
      auto_init: false,
    })
  else throw new Error('请核对 gh 登录和个人仓库，首次使用请运行 pnpm student:init --cloud')
  if (
    repo.full_name !== fullName ||
    repo.owner.login !== login ||
    repo.private !== true ||
    repo.archived ||
    repo.fork ||
    repo.description !== marker
  )
    throw new Error('拒绝使用非本人、非私有或来源不明的同名仓库')
  return repo
}
function address(repo: string) {
  return 'https://github.com/' + repo + '.git'
}
export function verifyWorkspace(root: string, fullName: string) {
  for (const flags of [[], ['--push']]) {
    if (git(root, 'remote', 'get-url', ...flags, '--all', 'origin') !== address(fullName))
      throw new Error('请在当前用户的私有学习目录执行。已停止写入')
  }
  if (git(root, 'rev-parse', '--show-prefix') !== '') throw new Error('需要在个人仓库根目录操作')
}
export function personal(root: string) {
  const repo = repository(false)
  verifyWorkspace(root, repo.full_name)
  return repo
}
function checkCourse(root: string) {
  const urls = git(root, 'remote', 'get-url', '--all', 'upstream')
  if (
    urls !== course ||
    git(root, 'remote', 'get-url', '--push', '--all', 'upstream') !== 'DISABLED'
  )
    throw new Error('请核对 upstream，要求公共课程只读')
}
export function initialize(root: string) {
  const target = resolve(root, '..', name)
  const exists = existsSync(target)
  if (exists && !existsSync(resolve(target, '.git')))
    throw new Error('目标目录已存在，请先核对 ' + target)
  const repo = repository(!exists)
  const url = address(repo.full_name)
  if (exists) {
    verifyWorkspace(target, repo.full_name)
    checkCourse(target)
  } else {
    const heads = git(root, 'ls-remote', '--heads', url)
    if (heads && !heads.includes('refs/heads/main'))
      throw new Error('个人仓库缺少 main，保留原仓库')
    git(
      root,
      'clone',
      '--single-branch',
      '--no-tags',
      '--branch',
      'main',
      heads ? url : course,
      target,
    )
    if (!heads) git(target, 'remote', 'set-url', 'origin', url)
    git(target, 'remote', 'add', '-t', 'main', 'upstream', course)
    git(target, 'remote', 'set-url', '--push', 'upstream', 'DISABLED')
    verifyWorkspace(target, repo.full_name)
    checkCourse(target)
    if (!heads) git(target, 'push', '--no-follow-tags', '-u', 'origin', 'main:main')
  }
  return '个人目录 ' + target + '。在该目录安装依赖。原目录练习和私人档案保持原样。'
}
export function mergeCourse(root: string, ref: string) {
  if (git(root, 'status', '--porcelain') || git(root, 'branch', '--show-current') === '')
    throw new Error('工作区有修改或未检出分支，请先保存自己的工作')
  const base = git(root, 'merge-base', 'HEAD', ref)
  const changed = (end: string) =>
    git(root, 'diff', '--name-only', '--no-renames', base, end).split('\n')
  const local = new Set(changed('HEAD'))
  for (const path of changed(ref)) {
    if (path.startsWith('learning/') && path !== 'learning/README.md')
      throw new Error('课程更新触及私人记录')
    if (path.startsWith('exercises/') && local.has(path))
      throw new Error('课程和个人练习修改了同一文件，请先手工比较 ' + path)
  }
  if (run('git', ['merge-tree', '--write-tree', 'HEAD', ref], root).status !== 0)
    throw new Error('课程存在合并冲突，请先 git diff HEAD ' + ref)
  git(root, 'merge', '--no-edit', '--no-overwrite-ignore', ref)
  return '已合入课程更新，请执行 pnpm install --frozen-lockfile 和 pnpm check'
}
export function update(root: string) {
  git(root, 'fetch', '--no-tags', course, 'refs/heads/main')
  return mergeCourse(root, git(root, 'rev-parse', 'FETCH_HEAD'))
}
