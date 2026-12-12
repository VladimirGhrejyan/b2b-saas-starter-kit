import {Injectable} from '@nestjs/common'

import type {RoleId, TenantActor, TenantId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {CreateRoleInput, RoleOutput, TenantRolesOutput, UpdateRoleInput} from '@b2b-saas-starter-kit/contracts'

import {
  CreateCustomRoleUseCase,
  DeleteCustomRoleUseCase,
  ListRolesQuery,
  UpdateCustomRoleUseCase,
} from '@b2b-saas-starter-kit/composition'

import {RolesMapper} from './dto/roles.mapper'

@Injectable()
export class RolesService {
  constructor(
    private readonly listRoles: ListRolesQuery,
    private readonly createCustomRole: CreateCustomRoleUseCase,
    private readonly updateCustomRole: UpdateCustomRoleUseCase,
    private readonly deleteCustomRole: DeleteCustomRoleUseCase,
  ) {}

  async list(tenantId: TenantId, actor: TenantActor): Promise<TenantRolesOutput> {
    const result = await this.listRoles.execute(RolesMapper.toListQuery(tenantId, actor))

    return RolesMapper.toListOutput(result)
  }

  async create(tenantId: TenantId, actor: TenantActor, input: CreateRoleInput): Promise<RoleOutput> {
    const result = await this.createCustomRole.execute(RolesMapper.toCreateCommand(tenantId, actor, input))

    return RolesMapper.toRoleOutput(result)
  }

  async update(tenantId: TenantId, roleId: RoleId, actor: TenantActor, input: UpdateRoleInput): Promise<RoleOutput> {
    const result = await this.updateCustomRole.execute(RolesMapper.toUpdateCommand(tenantId, roleId, actor, input))

    return RolesMapper.toRoleOutput(result)
  }

  async delete(tenantId: TenantId, roleId: RoleId, actor: TenantActor): Promise<void> {
    await this.deleteCustomRole.execute(RolesMapper.toDeleteCommand(tenantId, roleId, actor))
  }
}
