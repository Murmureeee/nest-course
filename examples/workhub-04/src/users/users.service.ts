import { Injectable, NotFoundException } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
}
