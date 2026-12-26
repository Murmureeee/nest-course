import { PrismaPg } from '@prisma/adapter-pg'

import { hashPassword } from '../dist/auth/password.util.js'
import { PrismaClient } from '../dist/generated/prisma/client.js'

const connectionString = process.env['DATABASE_URL']
if (!connectionString) throw new Error('请在当前工程的 .env 中配置 DATABASE_URL')

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

async function main() {
  // 1. 创建两家示例公司（幂等 upsert，重复执行不会报冲突）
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

  // 2. 创建 3 位全局用户（Lin 同时在两家公司担任不同角色！）
  const lin = await prisma.user.upsert({
    where: { email: 'lin@workhub.local' },
    update: {},
    create: {
      name: 'Lin',
      email: 'lin@workhub.local',
      passwordHash: await hashPassword('Workhub123!'),
    },
  })
  const mei = await prisma.user.upsert({
    where: { email: 'mei@workhub.local' },
    update: {},
    create: {
      name: 'Mei',
      email: 'mei@workhub.local',
      passwordHash: await hashPassword('Workhub123!'),
    },
  })
  const bo = await prisma.user.upsert({
    where: { email: 'bo@workhub.local' },
    update: {},
    create: {
      name: 'Bo',
      email: 'bo@workhub.local',
      passwordHash: await hashPassword('Workhub123!'),
    },
  })

  // 3. 绑定成员关系（同一用户在 A 公司是 owner，在 B 公司可以是普通 member）
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: acme.id, userId: lin.id } },
    update: {},
    create: { tenantId: acme.id, userId: lin.id, role: 'owner' },
  })
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: acme.id, userId: mei.id } },
    update: {},
    create: { tenantId: acme.id, userId: mei.id, role: 'agent' },
  })
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: nova.id, userId: bo.id } },
    update: {},
    create: { tenantId: nova.id, userId: bo.id, role: 'owner' },
  })
  await prisma.membership.upsert({
    where: { tenantId_userId: { tenantId: nova.id, userId: lin.id } },
    update: {},
    create: { tenantId: nova.id, userId: lin.id, role: 'member' },
  })

  // 4. 仅在工单表为空时灌入演示工单
  const existing = await prisma.ticket.count()
  if (existing === 0) {
    await prisma.ticket.createMany({
      data: [
        {
          tenantId: acme.id,
          title: '3 楼会议室投影仪无信号',
          description: 'HDMI 接口松动，需要更换转接头',
          priority: 'high',
          status: 'open',
          createdById: lin.id,
        },
        {
          tenantId: acme.id,
          title: '新同事开通测试环境 VPN',
          description: '请协助分配研发组 VPN 账号',
          priority: 'medium',
          status: 'in_progress',
          createdById: lin.id,
          assigneeId: mei.id,
        },
        {
          tenantId: nova.id,
          title: '设计素材服务器磁盘告警',
          description: 'NAS 存储已使用 92%，需要扩容',
          priority: 'high',
          status: 'open',
          createdById: bo.id,
        },
      ],
    })
  }

  console.log('Seed 完成：', {
    tenants: { acme: acme.id, nova: nova.id },
    users: { lin: lin.id, mei: mei.id, bo: bo.id },
  })
}

try {
  await main()
} finally {
  await prisma.$disconnect()
}
