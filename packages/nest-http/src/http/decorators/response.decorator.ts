import {applyDecorators, HttpCode, SerializeOptions} from '@nestjs/common'
import {ApiResponse} from '@nestjs/swagger'
import type {ZodType} from 'zod'

export function Response(options: {readonly status: number; readonly description: string; readonly schema: ZodType}) {
  return applyDecorators(
    HttpCode(options.status),
    SerializeOptions({schema: options.schema}),
    ApiResponse({
      status: options.status,
      description: options.description,
      standardSchema: options.schema,
    }),
  )
}
