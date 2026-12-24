class Counter {
  value = 0
  name: string
  constructor(name: string) {
    this.name = name
  }
  add() {
    this.value += 1
    return this.name + this.value
  }
}
const first = new Counter('A')
const second = new Counter('A')
console.log(first.add(), first.add(), second.add(), first === second)
const key = Symbol('counter')
const bins = new Map<symbol, Counter>()
bins.set(key, first)
console.log(bins.get(key) === first, bins.get(Symbol('counter')))
