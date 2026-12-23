import { createServer } from 'node:http'

export interface Ticket {
  id: string
  title: string
  state: 'open' | 'closed'
}
export function seedTickets(): Ticket[] {
  return [
    { id: '1', title: '工位报修', state: 'open' },
    { id: '2', title: '门禁维修', state: 'closed' },
    { id: '3', title: '网络排查', state: 'open' },
  ]
}

// 保留工厂签名。每个用例都会调用它创建新的服务。只在这里及旁边的新文件写你的实现。
export function createTicketServer() {
  return createServer((_req, res) => {
    res.writeHead(501, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ status: 501, task: '从 01-detail 开始' }))
  })
}
