import { UseGuards, Body, Controller, Get, HttpCode, Post } from '@nestjs/common'

import type { TenantScope } from '../common/tenant-context.js'
import { CurrentTenant, Public, SkipTenant } from './auth.decorators.js'
import {
  type LoginDto,
  LoginSchema,
  type RefreshDto,
  RefreshSchema,
  type RegisterDto,
  RegisterSchema,
} from './auth.schema.js'
import { AuthService } from './auth.service.js'
import { LoginLimitGuard } from './login-limit.guard.js'

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  register(@Body({ schema: RegisterSchema }) dto: RegisterDto) {
    return this.authService.register(dto)
  }

  @Public()
  @Post('login')
  @UseGuards(LoginLimitGuard)
  @HttpCode(200)
  login(@Body({ schema: LoginSchema }) dto: LoginDto) {
    return this.authService.login(dto)
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: RefreshSchema }) dto: RefreshDto) {
    return this.authService.refresh(dto)
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Body({ schema: RefreshSchema }) dto: RefreshDto) {
    return this.authService.logout(dto)
  }

  @SkipTenant()
  @Get('me/tenants')
  myTenants() {
    return this.authService.listMyTenants()
  }

  @Get('me/tenant')
  currentTenant(@CurrentTenant() tenant: TenantScope) {
    return tenant
  }
}
