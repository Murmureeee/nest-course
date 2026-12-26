import { Controller, Get } from '@nestjs/common'

import { CurrentUser, SkipTenant } from '../auth/auth.decorators.js'
import type { AuthUser } from '../common/tenant-context.js'
import { UsersService } from './users.service.js'

@Controller('api/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @SkipTenant()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.usersService.findOne(user.userId)
  }
}
