import { text } from 'node:stream/consumers'
import { getHeapSnapshot } from 'node:v8'

class ExportSample {
  row = Buffer.alloc(1024)
}
interface Snapshot {
  snapshot: { meta: { node_fields: string[]; node_types: string[][] } }
  nodes: number[]
  strings: string[]
}
// 仅分析此实验进程自己的快照，不输出字符串表或写出文件。
async function scan() {
  const data = JSON.parse(await text(getHeapSnapshot())) as Snapshot
  const { node_fields: fields, node_types: types } = data.snapshot.meta
  const type = fields.indexOf('type')
  const name = fields.indexOf('name')
  const object = types[type]?.indexOf('object')
  if (type < 0 || name < 0 || object === undefined || object < 0)
    throw new Error('检查当前 V8 快照格式')
  let count = 0
  for (let i = 0; i < data.nodes.length; i += fields.length) {
    if (data.nodes[i + type] === object && data.strings[data.nodes[i + name]!] === 'ExportSample')
      count++
  }
  return count
}
const cache = Array.from({ length: 128 }, () => new ExportSample())
const held = await scan()
cache.length = 0
const released = await scan()
console.log(JSON.stringify({ held, released }))
