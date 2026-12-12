import {Body, Controller, HttpCode, Req, Res} from '@nestjs/common'

import type {
  AuthOkOutput,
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
  authOkOutputSchema,
  authSessionOutputSchema,
  authTokenSessionOutputSchema,
  forgotPasswordInputSchema,
  HttpStatus,
  loginInputSchema,
  logoutTokenInputSchema,
  refreshTokenInputSchema,
  registerUserInputSchema,
  registerUserOutputSchema,
  resetPasswordInputSchema,
  selectTenantInputSchema,
  setOrChangePasswordInputSchema,
} from '@b2b-saas-starter-kit/contracts'

import {ApiErrorResponses, ApiRoute, Public, Response} from '@b2b-saas-starter-kit/nest-http'

import {CurrentPrincipal} from '../../common/auth/principal/current-principal.decorator'
import type {AuthPrincipal} from '../../common/auth/principal/dev-principal.types'
import {requireUserPrincipal} from '../../common/auth/principal/require-user-principal'
import {TenantOptional} from '../../common/auth/principal/tenant-optional.decorator'
import {AuthRateLimits} from '../../common/auth/rate-limit/auth-rate-limits'
import {RateLimit} from '../../common/auth/rate-limit/rate-limit.decorator'
import {RefreshCookie} from '../../common/auth/refresh-cookie/refresh-cookie'
import type {RefreshCookieRequest, RefreshCookieResponse} from '../../common/auth/refresh-cookie/refresh-cookie.types'

import {AuthRoutes} from './auth.routes'
import {AuthService} from './auth.service'

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly refreshCookie: RefreshCookie,
  ) {}

  @Public()
  @RateLimit(AuthRateLimits.register)
  @ApiRoute(AuthRoutes.register)
  @Response({
    status: HttpStatus.CREATED,
    description: 'User registered',
    schema: registerUserOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.CONFLICT, description: 'Email is already taken'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many registration attempts'},
  ])
  register(@Body({schema: registerUserInputSchema}) body: RegisterUserInput): Promise<RegisterUserOutput> {
    return this.auth.register(body)
  }

  @Public()
  @RateLimit(AuthRateLimits.login)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.login)
  @Response({
    status: HttpStatus.OK,
    description: 'Signed in with refresh token in the body',
    schema: authTokenSessionOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Email or password is invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'User is suspended'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many login attempts'},
  ])
  login(@Body({schema: loginInputSchema}) body: LoginInput): Promise<AuthTokenSessionOutput> {
    return this.auth.tokenSignIn(body)
  }

  @Public()
  @RateLimit(AuthRateLimits.refresh)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.refresh)
  @Response({
    status: HttpStatus.OK,
    description: 'Access token refreshed from a body refresh token',
    schema: authTokenSessionOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Refresh token is invalid'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many refresh attempts'},
  ])
  refresh(@Body({schema: refreshTokenInputSchema}) body: RefreshTokenInput): Promise<AuthTokenSessionOutput> {
    return this.auth.tokenRefresh(body)
  }

  @Public()
  @RateLimit(AuthRateLimits.logout)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.logout)
  @Response({
    status: HttpStatus.OK,
    description: 'Signed out',
    schema: authOkOutputSchema,
  })
  @ApiErrorResponses([{status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many logout attempts'}])
  async logout(@Body({schema: logoutTokenInputSchema}) body: LogoutTokenInput): Promise<AuthOkOutput> {
    await this.auth.tokenSignOut(body)

    return {ok: true}
  }

  @Public()
  @RateLimit(AuthRateLimits.login)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.webLogin)
  @Response({
    status: HttpStatus.OK,
    description: 'Signed in and set the refresh cookie',
    schema: authSessionOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Email or password is invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'User is suspended'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many login attempts'},
  ])
  async webLogin(
    @Body({schema: loginInputSchema}) body: LoginInput,
    @Res({passthrough: true}) response: RefreshCookieResponse,
  ): Promise<AuthSessionOutput> {
    const result = await this.auth.signIn(body)

    this.refreshCookie.set(response, result.refreshToken)

    return result.session
  }

  @Public()
  @RateLimit(AuthRateLimits.refresh)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.webRefresh)
  @Response({
    status: HttpStatus.OK,
    description: 'Access token refreshed from the cookie',
    schema: authSessionOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.UNAUTHORIZED, description: 'Refresh cookie is invalid'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many refresh attempts'},
  ])
  async webRefresh(
    @Req() request: RefreshCookieRequest,
    @Res({passthrough: true}) response: RefreshCookieResponse,
  ): Promise<AuthSessionOutput> {
    const result = await this.auth.refresh(this.refreshCookie.read(request))

    this.refreshCookie.set(response, result.refreshToken)

    return result.session
  }

  @Public()
  @RateLimit(AuthRateLimits.logout)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.webLogout)
  @Response({
    status: HttpStatus.OK,
    description: 'Signed out and cleared the cookie',
    schema: authOkOutputSchema,
  })
  @ApiErrorResponses([{status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many logout attempts'}])
  async webLogout(
    @Req() request: RefreshCookieRequest,
    @Res({passthrough: true}) response: RefreshCookieResponse,
  ): Promise<AuthOkOutput> {
    await this.auth.signOut(this.refreshCookie.read(request))
    this.refreshCookie.clear(response)

    return {ok: true}
  }

  @TenantOptional()
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.selectTenant)
  @Response({
    status: HttpStatus.OK,
    description: 'Access token issued for the selected tenant',
    schema: authSessionOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Bearer token is missing or invalid'},
    {status: HttpStatus.FORBIDDEN, description: 'Active membership is required'},
  ])
  selectTenant(
    @Body({schema: selectTenantInputSchema}) body: SelectTenantInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<AuthSessionOutput> {
    return this.auth.chooseTenant(requireUserPrincipal(principal), body)
  }

  @Public()
  @RateLimit(AuthRateLimits.forgotPassword)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.forgotPassword)
  @Response({
    status: HttpStatus.OK,
    description: 'Password reset requested',
    schema: authOkOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many password-reset requests'},
  ])
  async forgotPassword(@Body({schema: forgotPasswordInputSchema}) body: ForgotPasswordInput): Promise<AuthOkOutput> {
    await this.auth.forgotPassword(body)

    return {ok: true}
  }

  @Public()
  @RateLimit(AuthRateLimits.resetPassword)
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.resetPassword)
  @Response({
    status: HttpStatus.OK,
    description: 'Password reset',
    schema: authOkOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Token or password is invalid'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Reset token is invalid'},
    {status: HttpStatus.TOO_MANY_REQUESTS, description: 'Too many password-reset attempts'},
  ])
  async resetPassword(@Body({schema: resetPasswordInputSchema}) body: ResetPasswordInput): Promise<AuthOkOutput> {
    await this.auth.reset(body)

    return {ok: true}
  }

  @TenantOptional()
  @HttpCode(HttpStatus.OK)
  @ApiRoute(AuthRoutes.setOrChangePassword)
  @Response({
    status: HttpStatus.OK,
    description: 'Local password set or changed',
    schema: authOkOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.UNAUTHORIZED, description: 'Bearer token is missing or current password is invalid'},
    {status: HttpStatus.CONFLICT, description: 'A local password is already set'},
    {status: HttpStatus.NOT_FOUND, description: 'User was not found'},
  ])
  async setOrChangePassword(
    @Body({schema: setOrChangePasswordInputSchema}) body: SetOrChangePasswordInput,
    @CurrentPrincipal() principal: AuthPrincipal,
  ): Promise<AuthOkOutput> {
    await this.auth.updatePassword(requireUserPrincipal(principal), body)

    return {ok: true}
  }
}
