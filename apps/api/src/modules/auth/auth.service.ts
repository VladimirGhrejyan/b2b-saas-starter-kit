import {Injectable} from '@nestjs/common'

import type {UserId} from '@b2b-saas-starter-kit/shared-kernel-types'
import type {
  AuthSessionOutput,
  AuthTokenSessionOutput,
  ForgotPasswordInput,
  LoginInput,
  LogoutTokenInput,
  RefreshTokenInput,
  RegisterUserInput,
  RegisterUserOutput,
  ResetPasswordInput,
  SelectTenantInput,
  SetOrChangePasswordInput,
} from '@b2b-saas-starter-kit/contracts'

import {
  InvalidRefreshTokenError,
  LoginUseCase,
  LogoutUseCase,
  RegisterUserUseCase,
  RequestPasswordResetUseCase,
  ResetPasswordUseCase,
  RotateRefreshUseCase,
  SelectTenantUseCase,
  SetOrChangePasswordUseCase,
} from '@b2b-saas-starter-kit/composition'

import {JwtAccessService} from '../../common/auth/jwt/jwt-access.service'

import {RegisterUserMapper} from './dto/register-user.mapper'

@Injectable()
export class AuthService {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly login: LoginUseCase,
    private readonly rotateRefresh: RotateRefreshUseCase,
    private readonly logout: LogoutUseCase,
    private readonly selectTenant: SelectTenantUseCase,
    private readonly requestPasswordReset: RequestPasswordResetUseCase,
    private readonly resetPassword: ResetPasswordUseCase,
    private readonly setOrChangePassword: SetOrChangePasswordUseCase,
    private readonly jwt: JwtAccessService,
  ) {}

  async register(input: RegisterUserInput): Promise<RegisterUserOutput> {
    const result = await this.registerUser.execute(RegisterUserMapper.toCommand(input))

    return RegisterUserMapper.toOutput(result)
  }

  async signIn(input: LoginInput): Promise<{session: AuthSessionOutput; refreshToken: string}> {
    const result = await this.login.execute({email: input.email, password: input.password})

    return {
      session: await this.session(result.userId, result.tenantId),
      refreshToken: result.refreshToken,
    }
  }

  async refresh(refreshToken: string | undefined): Promise<{session: AuthSessionOutput; refreshToken: string}> {
    if (refreshToken === undefined) {
      throw new InvalidRefreshTokenError()
    }

    const result = await this.rotateRefresh.execute({refreshToken})

    return {
      session: await this.session(result.userId),
      refreshToken: result.refreshToken,
    }
  }

  async tokenSignIn(input: LoginInput): Promise<AuthTokenSessionOutput> {
    const result = await this.signIn(input)

    return {...result.session, refreshToken: result.refreshToken}
  }

  async tokenRefresh(input: RefreshTokenInput): Promise<AuthTokenSessionOutput> {
    const result = await this.refresh(input.refreshToken)

    return {...result.session, refreshToken: result.refreshToken}
  }

  async tokenSignOut(input: LogoutTokenInput): Promise<void> {
    await this.signOut(input.refreshToken)
  }

  async signOut(refreshToken: string | undefined): Promise<void> {
    await this.logout.execute({refreshToken})
  }

  async chooseTenant(userId: UserId, input: SelectTenantInput): Promise<AuthSessionOutput> {
    const result = await this.selectTenant.execute({userId, tenantId: input.tenantId})

    return this.session(result.userId, result.tenantId)
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    await this.requestPasswordReset.execute({email: input.email})
  }

  async reset(input: ResetPasswordInput): Promise<void> {
    await this.resetPassword.execute({token: input.token, password: input.password})
  }

  async updatePassword(actorId: UserId, input: SetOrChangePasswordInput): Promise<void> {
    await this.setOrChangePassword.execute({
      actorId,
      password: input.password,
      currentPassword: input.currentPassword,
    })
  }

  private async session(
    userId: AuthSessionOutput['userId'],
    tenantId?: AuthSessionOutput['tenantId'],
  ): Promise<AuthSessionOutput> {
    return {
      accessToken: await this.jwt.sign({userId, tenantId}),
      expiresIn: this.jwt.expiresIn,
      userId,
      ...(tenantId === undefined ? {} : {tenantId}),
    }
  }
}
