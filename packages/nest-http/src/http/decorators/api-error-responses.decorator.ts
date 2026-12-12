import {applyDecorators} from '@nestjs/common'
import {ApiResponse} from '@nestjs/swagger'

import {errorOutputSchema} from '@b2b-saas-starter-kit/contracts'

export function ApiErrorResponses(responses: ReadonlyArray<{readonly status: number; readonly description: string}>) {
  return applyDecorators(
    ...responses.map(({status, description}) =>
      ApiResponse({
        status,
        description,
        standardSchema: errorOutputSchema,
      }),
    ),
  )
}
