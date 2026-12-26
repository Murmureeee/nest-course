import { Module } from '@nestjs/common'

import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { LoginLimitGuard } from './login-limit.guard.js'
import { TokenService } from './token.service.js'

@Module({
  controllers: [AuthController],
  providers: [LoginLimitGuard, TokenService, AuthService],
  exports: [TokenService, AuthService],
})
export class AuthModule {}
