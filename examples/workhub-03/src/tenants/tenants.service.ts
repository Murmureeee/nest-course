import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'

import { rethrowPrismaError } from '../common/prisma-error.util.js'
import { PrismaService } from '../prisma/prisma.service.js'
import type { AddMemberDto, CreateTenantDto } from './tenants.schema.js'

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        _count: { select: { memberships: true, tickets: true } },
      },
      orderBy: { createdAt: 'asc' },
    })
  }

  async create(dto: CreateTenantDto) {
    // 事务：创建公司与写入首位 owner 成员必须同生共死
    try {
      return await this.prisma.$transaction(async (tx) => {
        const owner = await tx.user.findUnique({
          where: { id: dto.ownerUserId },
          select: { id: true },
        })
        if (!owner) {
          throw new BadRequestException(`指定的创建人 ${dto.ownerUserId} 不存在`)
        }

        const tenant = await tx.tenant.create({
          data: {
            name: dto.name,
            slug: dto.slug,
            memberships: {
              create: { userId: dto.ownerUserId, role: 'owner' },
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            createdAt: true,
            memberships: {
              select: { id: true, userId: true, role: true },
            },
          },
        })
        return tenant
      })
    } catch (error) {
      rethrowPrismaError(error, `租户标识 ${dto.slug} 已被使用`)
    }
  }

  async listMembers(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true },
    })
    if (!tenant) {
      throw new NotFoundException(`找不到租户 ${tenantId}`)
    }

    return this.prisma.membership.findMany({
      where: { tenantId },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'asc' },
    })
  }

  async addMember(tenantId: string, dto: AddMemberDto) {
    try {
      return await this.prisma.membership.create({
        data: { tenantId, userId: dto.userId, role: dto.role },
        select: {
          id: true,
          tenantId: true,
          role: true,
          user: { select: { id: true, name: true, email: true } },
        },
      })
    } catch (error) {
      rethrowPrismaError(error, '该用户已经是此租户成员，请勿重复添加')
    }
  }
}
