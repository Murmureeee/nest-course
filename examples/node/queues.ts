function schedule() {
  const log = ['sync']
  process.nextTick(() => log.push('tick'))
  void Promise.resolve().then(() => log.push('promise'))
  queueMicrotask(() => log.push('micro'))
  return log
}
const esm = schedule()
setImmediate(() => {
  const callback = schedule()
  setImmediate(() => console.log(JSON.stringify({ esm, callback })))
})
