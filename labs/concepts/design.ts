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

const first = createRequest()
const second = createRequest()
console.log(await Promise.all([first('Lin'), second('Bo')]))
