import {Body, Controller, Param} from '@nestjs/common'

import type {
  AttachMemberInput,
  AttachMemberOutput,
  MembershipIdParam,
  ReplaceMembershipRolesInput,
  ReplaceMembershipRolesOutput,
  TenantIdParam,
  TenantMembersOutput,
} from '@b2b-saas-starter-kit/contracts'
import {
  attachMemberInputSchema,
  attachMemberOutputSchema,
  HttpStatus,
  membershipIdParamSchema,
  PermissionName,
  replaceMembershipRolesInputSchema,
  replaceMembershipRolesOutputSchema,
  tenantIdParamSchema,
  tenantMembersOutputSchema,
} from '@b2b-saas-starter-kit/contracts'

import {ApiErrorResponses, ApiRoute, Idempotent, Response} from '@b2b-saas-starter-kit/nest-http'

import {RequirePermission} from '../../common/auth/permission/require-permission.decorator'
import {CurrentPrincipal} from '../../common/auth/principal/current-principal.decorator'
import type {AuthPrincipal} from '../../common/auth/principal/dev-principal.types'
import {toTenantActor} from '../../common/auth/principal/to-tenant-actor'

import {MembersRoutes} from './members.routes'
import {MembersService} from './members.service'

@Controller()
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @RequirePermission(PermissionName.tenancyMembersRead)
  @ApiRoute(MembersRoutes.list)
  @Response({
    status: HttpStatus.OK,
    description: 'Tenant members',
    schema: tenantMembersOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Path parameters failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing tenancy.members.read or no active membership'},
  ])
  list(
    @Param({schema: tenantIdParamSchema}) params: TenantIdParam,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<TenantMembersOutput> {
    return this.members.list(params.tenantId, toTenantActor(principal))
  }

  @RequirePermission(PermissionName.tenancyMembersManage)
  @Idempotent()
  @ApiRoute(MembersRoutes.attach)
  @Response({
    status: HttpStatus.CREATED,
    description: 'Member attached',
    schema: attachMemberOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing tenancy.members.manage or Owner role assignment'},
    {status: HttpStatus.NOT_FOUND, description: 'User was not found'},
    {status: HttpStatus.CONFLICT, description: 'Membership already exists'},
  ])
  attach(
    @Param({schema: tenantIdParamSchema}) params: TenantIdParam,
    @Body({schema: attachMemberInputSchema}) body: AttachMemberInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<AttachMemberOutput> {
    return this.members.attach(params.tenantId, toTenantActor(principal), body)
  }

  @RequirePermission(PermissionName.tenancyMembersManage)
  @ApiRoute(MembersRoutes.replaceRoles)
  @Response({
    status: HttpStatus.OK,
    description: 'Membership roles replaced',
    schema: replaceMembershipRolesOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'x-user-id or x-tenant-id is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Missing tenancy.members.manage or Owner role assignment'},
    {status: HttpStatus.NOT_FOUND, description: 'Membership was not found'},
    {status: HttpStatus.CONFLICT, description: 'Would leave the tenant without an Owner'},
  ])
  replaceRoles(
    @Param({schema: membershipIdParamSchema}) params: MembershipIdParam,
    @Body({schema: replaceMembershipRolesInputSchema}) body: ReplaceMembershipRolesInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<ReplaceMembershipRolesOutput> {
    return this.members.replaceRoles(params.tenantId, params.membershipId, toTenantActor(principal), body)
  }
}
