import {Injectable} from '@nestjs/common'

import type {CreateUserInput, CreateUserOutput} from '@b2b-saas-starter-kit/contracts'

import {CreateUserUseCase} from '@b2b-saas-starter-kit/composition'

import {CreateUserMapper} from './dto/create-user.mapper'

@Injectable()
export class UsersService {
  constructor(private readonly createUser: CreateUserUseCase) {}

  async create(input: CreateUserInput): Promise<CreateUserOutput> {
    const result = await this.createUser.execute(CreateUserMapper.toCommand(input))

    return CreateUserMapper.toOutput(result)
  }
}
