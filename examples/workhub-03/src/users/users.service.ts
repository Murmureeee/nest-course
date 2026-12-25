import { Injectable, NotFoundException } from '@nestjs/common'

import { rethrowPrismaError } from '../common/prisma-error.util.js'
import { PrismaService } from '../prisma/prisma.service.js'
import type { CreateUserDto } from './users.schema.js'

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      select: USER_PUBLIC_SELECT,
      orderBy: { createdAt: 'asc' },
    })
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        ...USER_PUBLIC_SELECT,
        memberships: {
          select: {
            role: true,
            tenant: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    })
    if (!user) {
      throw new NotFoundException(`找不到编号为 ${id} 的用户`)
    }
    return user
  }

  async create(dto: CreateUserDto) {
    try {
      return await this.prisma.user.create({
        data: { name: dto.name, email: dto.email },
        select: USER_PUBLIC_SELECT,
      })
    } catch (error) {
      rethrowPrismaError(error, `邮箱 ${dto.email} 已被注册`)
    }
  }
}
