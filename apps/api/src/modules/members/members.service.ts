import {Injectable} from '@nestjs/common'

import type {MembershipId, TenantActor, TenantId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {
  AttachMemberInput,
  AttachMemberOutput,
  ReplaceMembershipRolesInput,
  ReplaceMembershipRolesOutput,
  TenantMembersOutput,
} from '@b2b-saas-starter-kit/contracts'

import {
  AttachMemberUseCase,
  ListTenantMembersQuery,
  ReplaceMembershipRolesUseCase,
} from '@b2b-saas-starter-kit/composition'

import {AttachMemberMapper} from './dto/attach-member.mapper'
import {ReplaceMembershipRolesMapper} from './dto/replace-membership-roles.mapper'
import {TenantMembersMapper} from './dto/tenant-members.mapper'

@Injectable()
export class MembersService {
  constructor(
    private readonly listTenantMembers: ListTenantMembersQuery,
    private readonly attachMember: AttachMemberUseCase,
    private readonly replaceMembershipRoles: ReplaceMembershipRolesUseCase,
  ) {}

  async list(tenantId: TenantId, actor: TenantActor): Promise<TenantMembersOutput> {
    const result = await this.listTenantMembers.execute(TenantMembersMapper.toQuery(tenantId, actor))

    return TenantMembersMapper.toOutput(result)
  }

  async attach(tenantId: TenantId, actor: TenantActor, input: AttachMemberInput): Promise<AttachMemberOutput> {
    const result = await this.attachMember.execute(AttachMemberMapper.toCommand(tenantId, actor, input))

    return AttachMemberMapper.toOutput(result)
  }

  async replaceRoles(
    tenantId: TenantId,
    membershipId: MembershipId,
    actor: TenantActor,
    input: ReplaceMembershipRolesInput,
  ): Promise<ReplaceMembershipRolesOutput> {
    const result = await this.replaceMembershipRoles.execute(
      ReplaceMembershipRolesMapper.toCommand(tenantId, membershipId, actor, input),
    )

    return ReplaceMembershipRolesMapper.toOutput(result)
  }
}
