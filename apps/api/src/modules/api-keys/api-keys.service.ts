import {Injectable} from '@nestjs/common'

import type {ApiKeyId, TenantActor, TenantId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {
  ApiKeyOutput,
  CreateApiKeyInput,
  CreateApiKeyOutput,
  TenantApiKeysOutput,
  UpdateApiKeyInput,
} from '@b2b-saas-starter-kit/contracts'

import {
  CreateApiKeyUseCase,
  ListApiKeysQuery,
  RevokeApiKeyUseCase,
  UpdateApiKeyUseCase,
} from '@b2b-saas-starter-kit/composition'

import {ApiKeysMapper} from './dto/api-keys.mapper'

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly createApiKey: CreateApiKeyUseCase,
    private readonly listApiKeys: ListApiKeysQuery,
    private readonly updateApiKey: UpdateApiKeyUseCase,
    private readonly revokeApiKey: RevokeApiKeyUseCase,
  ) {}

  async create(tenantId: TenantId, actor: TenantActor, input: CreateApiKeyInput): Promise<CreateApiKeyOutput> {
    const result = await this.createApiKey.execute(ApiKeysMapper.toCreateCommand(tenantId, actor, input))

    return ApiKeysMapper.toCreateOutput(result)
  }

  async list(tenantId: TenantId, actor: TenantActor): Promise<TenantApiKeysOutput> {
    const result = await this.listApiKeys.execute(ApiKeysMapper.toListQuery(tenantId, actor))

    return ApiKeysMapper.toListOutput(result)
  }

  async update(
    tenantId: TenantId,
    apiKeyId: ApiKeyId,
    actor: TenantActor,
    input: UpdateApiKeyInput,
  ): Promise<ApiKeyOutput> {
    const result = await this.updateApiKey.execute(ApiKeysMapper.toUpdateCommand(tenantId, apiKeyId, actor, input))

    return ApiKeysMapper.toApiKeyOutput(result)
  }

  async revoke(tenantId: TenantId, apiKeyId: ApiKeyId, actor: TenantActor): Promise<void> {
    await this.revokeApiKey.execute(ApiKeysMapper.toRevokeCommand(tenantId, apiKeyId, actor))
  }
}
