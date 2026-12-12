import {Inject, Injectable} from '@nestjs/common'

import type {TenantActor, TenantId, UserId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {CreateTenantInput, CreateTenantOutput, GetTenantOutput} from '@b2b-saas-starter-kit/contracts'

import type {TenantContext} from '@b2b-saas-starter-kit/platform'
import {TENANT_CONTEXT} from '@b2b-saas-starter-kit/platform'

import {CreateTenantUseCase, GetTenantQuery} from '@b2b-saas-starter-kit/composition'

import {CreateTenantMapper} from './dto/create-tenant.mapper'
import {GetTenantMapper} from './dto/get-tenant.mapper'

@Injectable()
export class TenantsService {
  constructor(
    private readonly createTenant: CreateTenantUseCase,
    private readonly getTenant: GetTenantQuery,
    @Inject(TENANT_CONTEXT) private readonly tenantContext: TenantContext,
  ) {}

  async create(input: CreateTenantInput, ownerUserId: UserId): Promise<CreateTenantOutput> {
    const result = await this.tenantContext.withoutTenantScope(() =>
      this.createTenant.execute(CreateTenantMapper.toCommand(input, ownerUserId)),
    )

    return CreateTenantMapper.toOutput(result)
  }

  async get(tenantId: TenantId, actor: TenantActor): Promise<GetTenantOutput> {
    const result = await this.getTenant.execute(GetTenantMapper.toQuery(tenantId, actor))

    return GetTenantMapper.toOutput(result)
  }
}
