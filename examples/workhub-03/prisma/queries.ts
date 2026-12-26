import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '../dist/generated/prisma/client.js'

const connectionString = process.env['DATABASE_URL']
if (!connectionString) throw new Error('请先配置 DATABASE_URL')

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
  log: ['query'],
})

try {
  const { id: tenantId } = await prisma.tenant.findUniqueOrThrow({ where: { slug: 'acme' } })
  const first = await prisma.ticket.findFirst({
    where: { tenantId },
    orderBy: { id: 'asc' },
    select: { id: true, title: true, status: true },
  })
  if (!first) throw new Error('请先给 Acme 准备示例工单')
  console.log('第一张', first)

  const other = await prisma.tenant.findUniqueOrThrow({ where: { slug: 'nova' } })
  const invisible = await prisma.ticket.findFirst({
    where: { id: first.id, tenantId: other.id },
    select: { id: true },
  })
  console.log('同一编号换公司', invisible)
  const orderBy = { id: 'asc' } as const

  console.log('A. 每张工单单独查一次创建人')
  const tickets = await prisma.ticket.findMany({
    where: { tenantId },
    orderBy,
    take: 2,
    select: { title: true, createdById: true },
  })
  for (const ticket of tickets) {
    const creator = await prisma.user.findUniqueOrThrow({
      where: { id: ticket.createdById },
      select: { name: true },
    })
    console.log(ticket.title, creator.name)
  }

  console.log('B. 一起读取创建人姓名')
  const rows = await prisma.ticket.findMany({
    where: { tenantId },
    orderBy,
    take: 2,
    select: { title: true, createdBy: { select: { name: true } } },
  })
  for (const row of rows) console.log(row.title, row.createdBy.name)

  console.log('C. 按状态统计')
  const stats = await prisma.ticket.groupBy({
    by: ['status'],
    where: { tenantId },
    _count: { _all: true },
  })
  const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
  for (const row of stats) byStatus[row.status] = row._count._all
  console.log(byStatus)
} finally {
  await prisma.$disconnect()
}
