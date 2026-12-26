import { PrismaPg } from '@prisma/adapter-pg'

import { hashPassword } from '../dist/auth/password.util.js'
import { PrismaClient } from '../dist/generated/prisma/client.js'

const connectionString = process.env['DATABASE_URL']
if (!connectionString) throw new Error('请在当前工程的 .env 中配置 DATABASE_URL')

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const demoPassword = 'Workhub123!'

  const acme = await prisma.tenant.upsert({
    where: { slug: 'acme' },
    update: {},
    create: { name: 'Acme 科技', slug: 'acme' },
  })
  const nova = await prisma.tenant.upsert({
    where: { slug: 'nova' },
    update: {},
    create: { name: 'Nova 设计', slug: 'nova' },
  })

  const lin = await prisma.user.upsert({
    where: { email: 'lin@workhub.local' },
    update: {},
    create: {
      name: 'Lin',
      email: 'lin@workhub.local',
      passwordHash: await hashPassword(demoPassword),
    },
  })
  const bo = await prisma.user.upsert({
    where: { email: 'bo@workhub.local' },
    update: {},
    create: {
      name: 'Bo',
      email: 'bo@workhub.local',
      passwordHash: await hashPassword(demoPassword),
    },
  })

  // Lin 在 Acme 是 owner，在 Nova 是普通 member；Bo 只在 Nova 是 owner
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: acme.id, userId: lin.id } },
    update: {},
    create: { tenantId: acme.id, userId: lin.id, role: 'owner' },
  })
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: nova.id, userId: lin.id } },
    update: {},
    create: { tenantId: nova.id, userId: lin.id, role: 'member' },
  })
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: nova.id, userId: bo.id } },
    update: {},
    create: { tenantId: nova.id, userId: bo.id, role: 'owner' },
  })

  console.log('Stage 04 Seed 完成（演示密码 Workhub123!）：', {
    tenants: { acme: acme.id, nova: nova.id },
    users: { lin: lin.email, bo: bo.email },
  })
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
