import assert from 'node:assert/strict'

type Build = (get: (key: string) => object) => object

function container(providers: Map<string, Build>) {
  const instances = new Map<string, object>()
  const waiting = new Set<string>()

  function resolve(key: string): object {
    const instance = instances.get(key)
    if (instance) return instance
    const build = providers.get(key)
    if (!build) throw new Error(`缺少依赖 ${key}`)
    if (waiting.has(key)) throw new Error(`循环依赖 ${[...waiting, key].join(' → ')}`)
    waiting.add(key)
    try {
      const value = build(resolve)
      instances.set(key, value)
      return value
    } finally {
      waiting.delete(key)
    }
  }
  return resolve
}

let clocks = 0
const providers = new Map<string, Build>([
  ['时钟', () => ({ id: ++clocks })],
  ['邮件', (get) => ({ clock: get('时钟') })],
  ['归档', (get) => ({ clock: get('时钟') })],
  ['报表', (get) => ({ mail: get('邮件'), archive: get('归档') })],
])

const get = container(providers)
const report = get('报表')
assert.equal(get('报表'), report)
assert.equal(clocks, 1)
console.log('同一容器的时钟创建次数', clocks)

const another = container(providers)
assert.notEqual(another('时钟'), get('时钟'))
console.log('两个容器的时钟创建总数', clocks)

const cyclic = new Map(providers)
cyclic.set('时钟', (lookup) => lookup('报表'))
assert.throws(() => container(cyclic)('报表'), /循环依赖 报表 → 邮件 → 时钟 → 报表/)

let attempts = 0
const flaky = new Map(providers)
flaky.set('时钟', () => {
  attempts++
  if (attempts === 1) throw new Error('时钟暂未就绪')
  return { id: attempts }
})
const retry = container(flaky)
assert.throws(() => retry('时钟'), /时钟暂未就绪/)
const clock = retry('时钟')
assert.equal(clock, retry('时钟'))
assert.equal(attempts, 2)
console.log('第一次失败后再取两次，工厂总调用次数', attempts)
