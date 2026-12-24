// 只在测试绑定后、发送首个请求前重选地址。见 https://fetch.spec.whatwg.org/#port-blocking
const blocked = new Set([
  1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669,
  6679, 6697, 10080,
])

export async function forFetch<T extends { port: number; close: () => Promise<void> }>(
  open: () => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const bound = await open()
    if (bound.port >= 1024 && !blocked.has(bound.port)) return bound
    await bound.close()
  }
  throw new Error('连续分配到 Fetch 限制的临时端口，未发送请求')
}
