type Viewer = { name: string }

function makeReport(viewer: Viewer) {
  return async (name: string) => {
    viewer.name = name
    await Promise.resolve()
    return viewer.name + ' 的工单'
  }
}

const shared = { name: '' }
function createRequest() {
  const viewer = process.argv.includes('--shared') ? shared : { name: '' }
  return makeReport(viewer)
}

async function reportFor(name: string) {
  await Promise.resolve()
  return name + ' 的工单'
}

const local = process.argv.includes('--local')
const first = local ? reportFor : createRequest()
const second = local ? reportFor : createRequest()
console.log('同一个函数', first === second)
console.log(await Promise.all([first('Lin'), second('Bo')]))
