import {Body, Controller, HttpCode, Param} from '@nestjs/common'

import type {
  CreateRoleInput,
  RoleIdParam,
  RoleOutput,
  TenantIdParam,
  TenantRolesOutput,
  UpdateRoleInput,
} from '@b2b-saas-starter-kit/contracts'
import {
  createRoleInputSchema,
  HttpStatus,
  PermissionName,
  roleIdParamSchema,
  roleOutputSchema,
  tenantIdParamSchema,
  tenantRolesOutputSchema,
  updateRoleInputSchema,
} from '@b2b-saas-starter-kit/contracts'

import {ApiErrorResponses, ApiRoute, Idempotent, Response} from '@b2b-saas-starter-kit/nest-http'

import {RequirePermission} from '../../common/auth/permission/require-permission.decorator'
import {CurrentPrincipal} from '../../common/auth/principal/current-principal.decorator'
import type {AuthPrincipal} from '../../common/auth/principal/dev-principal.types'
import {toTenantActor} from '../../common/auth/principal/to-tenant-actor'

import {RolesRoutes} from './roles.routes'
import {RolesService} from './roles.service'

@Controller()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @RequirePermission(PermissionName.authorizationRolesRead)
  @ApiRoute(RolesRoutes.list)
  @Response({
    status: HttpStatus.OK,
    description: 'Tenant roles',
    schema: tenantRolesOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Path parameters failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing authorization.roles.read or no active membership'},
  ])
  list(
    @Param({schema: tenantIdParamSchema}) params: TenantIdParam,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<TenantRolesOutput> {
    return this.roles.list(params.tenantId, toTenantActor(principal))
  }

  @RequirePermission(PermissionName.authorizationRolesManage)
  @Idempotent()
  @ApiRoute(RolesRoutes.create)
  @Response({
    status: HttpStatus.CREATED,
    description: 'Custom role created',
    schema: roleOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing authorization.roles.manage or no active membership'},
    {status: HttpStatus.CONFLICT, description: 'Role name is taken or reserved'},
  ])
  create(
    @Param({schema: tenantIdParamSchema}) params: TenantIdParam,
    @Body({schema: createRoleInputSchema}) body: CreateRoleInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<RoleOutput> {
    return this.roles.create(params.tenantId, toTenantActor(principal), body)
  }

  @RequirePermission(PermissionName.authorizationRolesManage)
  @ApiRoute(RolesRoutes.update)
  @Response({
    status: HttpStatus.OK,
    description: 'Custom role updated',
    schema: roleOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing authorization.roles.manage or system role is immutable'},
    {status: HttpStatus.NOT_FOUND, description: 'Role was not found'},
    {status: HttpStatus.CONFLICT, description: 'Role name is taken or reserved'},
  ])
  update(
    @Param({schema: roleIdParamSchema}) params: RoleIdParam,
    @Body({schema: updateRoleInputSchema}) body: UpdateRoleInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<RoleOutput> {
    return this.roles.update(params.tenantId, params.roleId, toTenantActor(principal), body)
  }

  @RequirePermission(PermissionName.authorizationRolesManage)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiRoute(RolesRoutes.delete)
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Path parameters failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing authorization.roles.manage or system role is immutable'},
    {status: HttpStatus.NOT_FOUND, description: 'Role was not found'},
    {status: HttpStatus.CONFLICT, description: 'Role is still assigned to a membership'},
  ])
  delete(
    @Param({schema: roleIdParamSchema}) params: RoleIdParam,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<void> {
    return this.roles.delete(params.tenantId, params.roleId, toTenantActor(principal))
  }
}
