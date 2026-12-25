import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'

import type { CreateUserDto, User } from './users.schema.js'

@Injectable()
export class UsersService {
  private readonly users: User[] = [
    { id: '1', name: 'Lin', email: 'lin@workhub.local', role: 'agent' },
    { id: '2', name: 'Mei', email: 'mei@workhub.local', role: 'member' },
  ]
  private nextId = 3

  findAll(): User[] {
    return [...this.users]
  }

  findById(id: string): User | undefined {
    return this.users.find((user) => user.id === id)
  }

  findOneOrThrow(id: string): User {
    const user = this.findById(id)
    if (!user) {
      throw new NotFoundException(`找不到编号为 ${id} 的用户`)
    }
    return user
  }

  create(dto: CreateUserDto): User {
    const duplicated = this.users.some((user) => user.email === dto.email)
    if (duplicated) {
      throw new ConflictException(`邮箱 ${dto.email} 已被注册`)
    }
    const user: User = {
      id: String(this.nextId++),
      name: dto.name,
      email: dto.email,
      role: dto.role,
    }
    this.users.push(user)
    return user
  }
}
