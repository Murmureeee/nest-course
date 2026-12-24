interface Store {
  read(id: string): string | undefined
}
function directory(store: Store, log: (line: string) => void) {
  return (id: string) => {
    const name = store.read(id)
    log(name === undefined ? 'miss' : 'hit')
    return name ?? '无记录'
  }
}
const rows = [{ id: '1', name: 'Lin' }]
const indexed = new Map(rows.map((row) => [row.id, row.name]))
const LIST: Store = { read: (id) => rows.find((row) => row.id === id)?.name }
const INDEX: Store = { read: (id) => indexed.get(id) }
const STORE = Symbol('store')
for (const adapter of [LIST, INDEX]) {
  const registry = new Map([[STORE, adapter]])
  const selected = registry.get(STORE)
  if (!selected) throw new Error('缺少 store')
  const lines: string[] = []
  const lookup = directory(selected, (line) => lines.push(line))
  console.log(lookup('1'), lookup('99'), lines)
}
