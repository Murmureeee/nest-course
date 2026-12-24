// 只走读报表依赖。没有登记、缓存或创建实例。
interface Step {
  name: string
  needs: Step[]
}
const clock: Step = { name: '时钟', needs: [] }
const report: Step = {
  name: '报表',
  needs: [
    { name: '邮件', needs: [clock] },
    { name: '归档', needs: [clock] },
  ],
}
if (process.argv[2] === 'cycle') clock.needs.push(report)
function trace(step: Step, waiting: Step[]) {
  const path = [...waiting, step]
  const names = path.map((item) => item.name).join(' → ')
  if (waiting.includes(step)) {
    console.log('回到等待中的节点', names)
    return
  }
  console.log('进入', names)
  for (const child of step.needs) trace(child, path)
  console.log('返回', step.name)
}
trace(report, [])
