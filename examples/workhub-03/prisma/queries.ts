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
  console.log(stats)
} finally {
  await prisma.$disconnect()
}
