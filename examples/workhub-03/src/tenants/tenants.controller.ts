import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common'

import { Roles } from '../common/roles.decorator.js'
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

  @Get()
  findAll() {
    return this.tenantsService.findAll()
  }

  @Post()
  @Roles('admin')
  create(@Body({ schema: CreateTenantSchema }) dto: CreateTenantDto) {
    return this.tenantsService.create(dto)
  }

  @Get(':tenantId/members')
  listMembers(@Param('tenantId', ParseUUIDPipe) tenantId: string) {
    return this.tenantsService.listMembers(tenantId)
  }

  @Post(':tenantId/members')
  @Roles('admin')
  addMember(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Body({ schema: AddMemberSchema }) dto: AddMemberDto,
  ) {
    return this.tenantsService.addMember(tenantId, dto)
  }
}
