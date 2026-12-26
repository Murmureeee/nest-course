import { createServer } from 'node:http'

for (const port of [15173, 15174]) {
  createServer((_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(`<p id="result">尝试读取健康检查…</p>
<script>
const out = document.querySelector('#result')
fetch('http://127.0.0.1:${Number(process.env.PORT ?? 3000)}/health', {headers: {'X-Request-Id': 'cors-demo'}})
  .then(r => r.json())
  .then(body => out.textContent = location.origin + ' 读到 ' + body.status)
  .catch(() => out.textContent = location.origin + ' 无法读取，请打开 Network 查看')
</script>`)
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
