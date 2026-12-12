import {Module, StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe} from '@nestjs/common'
import {APP_FILTER, APP_INTERCEPTOR, APP_PIPE, NestFactory} from '@nestjs/core'
import {describe, expect, it} from 'vitest'

import {ApiExceptionFilter} from '../filters/api-exception.filter'

import {createHttpProviders} from './create-http-providers'

describe('createHttpProviders', () => {
  it('registers the standard-schema pipe, exception filter, and serializer', () => {
    const providers = createHttpProviders()
    const pipeProvider = providers[0] as {provide: unknown; useFactory: () => StandardSchemaValidationPipe}
    const filterProvider = providers[1] as {provide: unknown; useFactory: () => ApiExceptionFilter}

    expect(pipeProvider.provide).toBe(APP_PIPE)
    expect(pipeProvider.useFactory()).toBeInstanceOf(StandardSchemaValidationPipe)
    expect(filterProvider.provide).toBe(APP_FILTER)
    expect(filterProvider.useFactory()).toBeInstanceOf(ApiExceptionFilter)
    expect(providers[2]).toEqual({provide: APP_INTERCEPTOR, useClass: StandardSchemaSerializerInterceptor})
  })

  it('boots the standard-schema pipe and serializer under Nest DI', async () => {
    @Module({providers: createHttpProviders()})
    class ProbeModule {}

    const app = await NestFactory.create(
      ProbeModule,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- options class is type-only
      {logger: false},
    )

    try {
      await app.init()
    } finally {
      await app.close()
    }
  })
})
