// 不依赖 Node。网页的请求实验与服务端复用相同的读取逻辑。
export interface User {
  id: string
  name: string
  email: string
}
export function initialUsers(): User[] {
  return [
    { id: '1', name: 'Lin', email: 'lin@example.org' },
    { id: '2', name: 'Mei', email: 'mei@example.org' },
  ]
}

// #region problem
export function problem(status: number, code: string, title: string, requestId: string) {
  return {
    status,
    body: {
      type: 'https://example.org/problems/' + code.toLowerCase().replaceAll('_', '-'),
      title,
      status,
      code,
      requestId,
    },
  }
}
// #endregion problem
// #region positive
function positive(query: URLSearchParams, key: string, fallback: number) {
  const values = query.getAll(key)
  if (values.length === 0) return fallback
  const text = values[0] ?? ''
  if (values.length !== 1 || !/^[1-9][0-9]*$/.test(text)) return null
  const value = Number(text)
  return Number.isSafeInteger(value) ? value : null
}
// #endregion positive

export function readUsers(users: User[], url: URL, requestId: string) {
  if (url.pathname === '/api/v1/health') return { status: 200, body: { status: 'ok' } }
  if (url.pathname === '/api/v1/users') {
    const page = positive(url.searchParams, 'page', 1)
    const pageSize = positive(url.searchParams, 'pageSize', 20)
    if (!page || !pageSize || pageSize > 100 || !Number.isSafeInteger(page * pageSize))
      return problem(400, 'INVALID_PAGINATION', '页码或每页条数无效', requestId)
    const start = (page - 1) * pageSize
    return {
      status: 200,
      body: {
        items: users.slice(start, start + pageSize),
        pagination: {
          page,
          pageSize,
          total: users.length,
          totalPages: Math.ceil(users.length / pageSize),
        },
      },
    }
  }
  const match = /^\/api\/v1\/users\/([^/]+)$/.exec(url.pathname)
  if (!match) return problem(404, 'RESOURCE_NOT_FOUND', '找不到这个路径', requestId)
  const user = users.find((item) => item.id === match[1])
  return user
    ? { status: 200, body: user }
    : problem(404, 'USER_NOT_FOUND', '用户不存在', requestId)
}

// #region addUser
export function addUser(users: User[], input: unknown, requestId: string) {
  const name =
    typeof input === 'object' && input !== null && 'name' in input && typeof input.name === 'string'
      ? input.name.trim()
      : ''
  const email =
    typeof input === 'object' &&
    input !== null &&
    'email' in input &&
    typeof input.email === 'string'
      ? input.email.trim().toLowerCase()
      : ''
  const errors = []
  if (!name || name.length > 50)
    errors.push({ field: 'name', code: 'INVALID_NAME', message: '姓名需为 1～50 个字符' })
  // 教学用最小格式规则，生产注册还需要邮箱所有权验证。
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.push({ field: 'email', code: 'INVALID_EMAIL', message: '请检查邮箱格式' })
  if (errors.length > 0) {
    const result = problem(422, 'VALIDATION_FAILED', '提交的字段有误', requestId)
    return { ...result, body: { ...result.body, errors } }
  }
  if (users.some((user) => user.email === email))
    return problem(409, 'USER_EMAIL_ALREADY_EXISTS', '邮箱已被使用', requestId)
  const user = { id: String(users.length + 1), name, email }
  users.push(user)
  return { status: 201, location: '/api/v1/users/' + user.id, body: user }
}
// #endregion addUser
