function schedule() {
  const log = ['sync']
  process.nextTick(() => log.push('tick'))
  void Promise.resolve().then(() => log.push('promise'))
  queueMicrotask(() => log.push('micro'))
  return log
}
// 显式从微任务恢复，避免模块启动方式改变第一组的执行位置。
await Promise.resolve()
const esm = schedule()
setImmediate(() => {
  const callback = schedule()
  setImmediate(() => console.log(JSON.stringify({ esm, callback })))
})
