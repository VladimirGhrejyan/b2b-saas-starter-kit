import {Inject, Injectable} from '@nestjs/common'

import type {TenantActor, TenantId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {
  AcceptInvitationInput,
  AcceptInvitationOutput,
  InviteMemberInput,
  InviteMemberOutput,
} from '@b2b-saas-starter-kit/contracts'

import type {TenantContext} from '@b2b-saas-starter-kit/platform'
import {TENANT_CONTEXT} from '@b2b-saas-starter-kit/platform'

import {AcceptInvitationUseCase, InviteMemberUseCase} from '@b2b-saas-starter-kit/composition'

import {AcceptInvitationMapper} from './dto/accept-invitation.mapper'
import {InviteMemberMapper} from './dto/invite-member.mapper'

@Injectable()
export class InvitationsService {
  constructor(
    private readonly inviteMember: InviteMemberUseCase,
    private readonly acceptInvitation: AcceptInvitationUseCase,
    @Inject(TENANT_CONTEXT) private readonly tenantContext: TenantContext,
  ) {}

  async invite(tenantId: TenantId, actor: TenantActor, input: InviteMemberInput): Promise<InviteMemberOutput> {
    const result = await this.inviteMember.execute(InviteMemberMapper.toCommand(tenantId, actor, input))

    return InviteMemberMapper.toOutput(result)
  }

  async accept(input: AcceptInvitationInput): Promise<AcceptInvitationOutput> {
    const result = await this.tenantContext.withoutTenantScope(() =>
      this.acceptInvitation.execute(AcceptInvitationMapper.toCommand(input)),
    )

    return AcceptInvitationMapper.toOutput(result)
  }
}
