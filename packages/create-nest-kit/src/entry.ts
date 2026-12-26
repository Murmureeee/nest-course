const name = process.argv[2]
if (!name) {
  console.error('请提供项目名，例如 node src/entry.ts bookmarks')
  process.exitCode = 1
} else {
  console.log('准备创建', name)
}
