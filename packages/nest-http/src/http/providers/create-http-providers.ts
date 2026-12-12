import type {Provider} from '@nestjs/common'
import {StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe} from '@nestjs/common'
import {APP_FILTER, APP_INTERCEPTOR, APP_PIPE} from '@nestjs/core'

import {ApiExceptionFilter} from '../filters/api-exception.filter'
import {SchemaValidationException} from '../filters/schema-validation.exception'

import type {CreateHttpProvidersOptions} from './create-http-providers.types'

export function createHttpProviders(options: CreateHttpProvidersOptions = {}): Provider[] {
  const codedErrorHttpStatuses = options.codedErrorHttpStatuses ?? {}

  return [
    {
      provide: APP_PIPE,
      useFactory: () =>
        new StandardSchemaValidationPipe({
          exceptionFactory: (issues) => new SchemaValidationException(issues),
        }),
    },
    {
      provide: APP_FILTER,
      useFactory: () => new ApiExceptionFilter(codedErrorHttpStatuses),
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: StandardSchemaSerializerInterceptor,
    },
  ]
}
