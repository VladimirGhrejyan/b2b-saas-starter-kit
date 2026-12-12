import {Body, Controller, Param} from '@nestjs/common'

import type {
  CreateTenantInput,
  CreateTenantOutput,
  GetTenantOutput,
  TenantIdParam,
} from '@b2b-saas-starter-kit/contracts'
import {
  createTenantInputSchema,
  createTenantOutputSchema,
  getTenantOutputSchema,
  HttpStatus,
  PermissionName,
  tenantIdParamSchema,
} from '@b2b-saas-starter-kit/contracts'

import {ApiErrorResponses, ApiRoute, Idempotent, Response} from '@b2b-saas-starter-kit/nest-http'

import {RequirePermission} from '../../common/auth/permission/require-permission.decorator'
import {CurrentPrincipal} from '../../common/auth/principal/current-principal.decorator'
import type {AuthPrincipal} from '../../common/auth/principal/dev-principal.types'
import {requireUserPrincipal} from '../../common/auth/principal/require-user-principal'
import {TenantOptional} from '../../common/auth/principal/tenant-optional.decorator'
import {toTenantActor} from '../../common/auth/principal/to-tenant-actor'

import {TenantsRoutes} from './tenants.routes'
import {TenantsService} from './tenants.service'

@Controller()
export class TenantsController {
  constructor(private readonly tenants: TenantsService) {}

  @TenantOptional()
  @Idempotent()
  @ApiRoute(TenantsRoutes.create)
  @Response({
    status: HttpStatus.CREATED,
    description: 'Tenant created with Owner, Admin, and Member roles',
    schema: createTenantOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation or Idempotency-Key is missing'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id is missing or invalid'},
    {status: HttpStatus.NOT_FOUND, description: 'Owner user was not found'},
    {status: HttpStatus.CONFLICT, description: 'Idempotency-Key is in progress or was reused with a different body'},
  ])
  create(
    @Body({schema: createTenantInputSchema}) body: CreateTenantInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<CreateTenantOutput> {
    return this.tenants.create(body, requireUserPrincipal(principal))
  }

  @RequirePermission(PermissionName.tenancyTenantRead)
  @ApiRoute(TenantsRoutes.get)
  @Response({
    status: HttpStatus.OK,
    description: 'Tenant',
    schema: getTenantOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Path parameters failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing tenancy.tenant.read or no active membership'},
    {status: HttpStatus.NOT_FOUND, description: 'Tenant was not found'},
  ])
  get(
    @Param({schema: tenantIdParamSchema}) params: TenantIdParam,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<GetTenantOutput> {
    return this.tenants.get(params.tenantId, toTenantActor(principal))
  }
}
