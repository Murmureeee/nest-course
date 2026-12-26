import { Body, Controller, Get, Post } from '@nestjs/common'

import { CurrentTenant, CurrentUser, Roles, SkipTenant } from '../auth/auth.decorators.js'
import type { AuthUser, TenantScope } from '../common/tenant-context.js'
import {
  type AddMemberDto,
  AddMemberSchema,
  type CreateTenantDto,
  CreateTenantSchema,
} from './tenants.schema.js'
import { TenantsService } from './tenants.service.js'

@Controller('api/tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @SkipTenant()
  create(
    @Body({ schema: CreateTenantSchema }) dto: CreateTenantDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.tenantsService.create(dto, user.userId)
  }

  @Get('members')
  @Roles('owner', 'admin', 'agent')
  listMembers(@CurrentTenant() tenant: TenantScope) {
    return this.tenantsService.listMembers(tenant.tenantId)
  }

  @Post('members')
  @Roles('owner')
  addMember(
    @CurrentTenant() tenant: TenantScope,
    @Body({ schema: AddMemberSchema }) dto: AddMemberDto,
  ) {
    return this.tenantsService.addMember(tenant.tenantId, dto)
  }
}
