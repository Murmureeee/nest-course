import { PrismaPg } from '@prisma/adapter-pg'

import { hashPassword } from '../src/auth/password.util.js'
import { PrismaClient } from '../src/generated/prisma/client.js'

const connectionString =
  process.env['DATABASE_URL'] ??
  'postgresql://workhub:workhub_dev_password@127.0.0.1:5432/workhub?schema=public'

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  const demoPassword = await hashPassword('Workhub123!')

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
    create: { name: 'Lin', email: 'lin@workhub.local', passwordHash: demoPassword },
  })
  const bo = await prisma.user.upsert({
    where: { email: 'bo@workhub.local' },
    update: {},
    create: { name: 'Bo', email: 'bo@workhub.local', passwordHash: demoPassword },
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
