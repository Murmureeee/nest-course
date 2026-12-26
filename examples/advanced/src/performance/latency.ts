import { summarize } from './summary.js'

const repeat = (count: number, ms: number, ok = true) =>
  Array.from({ length: count }, () => ({ ms, ok }))

console.log('都一样快', summarize(repeat(100, 40)))
console.log('十次慢', summarize([...repeat(90, 20), ...repeat(10, 220)]))
console.log('一次特别慢', summarize([...repeat(99, 20), ...repeat(1, 2020)]))
console.log('十次很快就报错', summarize([...repeat(90, 20), ...repeat(10, 1, false)]))
