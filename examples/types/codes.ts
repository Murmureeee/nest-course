const catalog = {
  LOST: { status: 404, title: '找不到书' },
  TAKEN: { status: 409, title: '已被借走' },
} as const satisfies Record<string, { status: number; title: string }>
type Table = typeof catalog
type Code = keyof Table
type Statuses = { [K in Code]: Table[K]['status'] }
const states: Statuses = { LOST: 404, TAKEN: 409 }
function explain(code: Code) {
  return catalog[code].title
}
console.log(states.TAKEN, explain('TAKEN'))
