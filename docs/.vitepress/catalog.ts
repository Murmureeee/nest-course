import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
export function catalog(folder: string) {
  return readdirSync(join(root, folder))
    .filter((name) => /^\d\d\.md$/.test(name))
    .sort()
    .map((file) => {
      const text = readFileSync(join(root, folder, file), 'utf8').match(/^# (.+)$/m)?.[1]
      if (!text) throw new Error('章节标题缺失 ' + file)
      return { text, link: '/' + folder + '/' + file.slice(0, 2) }
    })
}
