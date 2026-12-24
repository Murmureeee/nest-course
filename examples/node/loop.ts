import { readFile } from 'node:fs'

function race(log: string[]) {
  return new Promise<string[]>((resolve) => {
    let pending = 2
    function mark(label: string) {
      log.push(label)
      if (--pending === 0) resolve(log)
    }
    setTimeout(() => mark('timer'), 0)
    setImmediate(() => mark('check'))
  })
}
const top = race([])
const io = new Promise<string[]>((resolve, reject) => {
  readFile(import.meta.filename, (error) => {
    if (error) reject(error)
    else resolve(race(['read']))
  })
})
console.log(JSON.stringify({ top: await top, io: await io }))
