const [, , path = '/api/v1/health', body, role = 'editor', media = 'application/json'] =
  process.argv
if (!path.startsWith('/')) throw new Error('路径须以 / 开头')
const res = await fetch('http://127.0.0.1:3104' + path, {
  headers: {
    ...(role === 'none' ? {} : { 'x-demo-role': role }),
    ...(body !== undefined ? { 'content-type': media } : {}),
  },
  ...(body !== undefined
    ? {
        method: 'POST',
        body:
          body === 'broken'
            ? '{'
            : body === 'empty'
              ? '{}'
              : JSON.stringify({ title: body, owner: 'private-input' }),
      }
    : {}),
})
console.log(res.status, Object.fromEntries(res.headers), await res.text())
