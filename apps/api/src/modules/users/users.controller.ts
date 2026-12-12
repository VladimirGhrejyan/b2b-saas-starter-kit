import {Body, Controller} from '@nestjs/common'

import type {CreateUserInput, CreateUserOutput} from '@b2b-saas-starter-kit/contracts'
import {createUserInputSchema, createUserOutputSchema, HttpStatus} from '@b2b-saas-starter-kit/contracts'

import {ApiErrorResponses, ApiRoute, Public, Response} from '@b2b-saas-starter-kit/nest-http'

import {UsersRoutes} from './users.routes'
import {UsersService} from './users.service'

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Public()
  @ApiRoute(UsersRoutes.create)
  @Response({
    status: HttpStatus.CREATED,
    description: 'User created',
    schema: createUserOutputSchema,
  })
  @ApiErrorResponses([
    {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
    {status: HttpStatus.CONFLICT, description: 'Email is already taken'},
  ])
  create(@Body({schema: createUserInputSchema}) body: CreateUserInput): Promise<CreateUserOutput> {
    return this.users.create(body)
  }
}
