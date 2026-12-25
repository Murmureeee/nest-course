import { Body, Controller, Get, Param, Post } from '@nestjs/common'

import { PositiveIdPipe } from '../common/positive-id.pipe.js'
import { Roles } from '../common/roles.decorator.js'
import { type CreateUserDto, CreateUserSchema } from './users.schema.js'
import { UsersService } from './users.service.js'

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll()
  }

  @Get(':id')
  findOne(@Param('id', PositiveIdPipe) id: string) {
    return this.usersService.findOneOrThrow(id)
  }

  @Post()
  @Roles('admin')
  create(@Body({ schema: CreateUserSchema }) dto: CreateUserDto) {
    return this.usersService.create(dto)
  }
}
