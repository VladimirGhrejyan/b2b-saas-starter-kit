import type {StandardSchemaConverter} from '@nestjs/swagger'
import {toJSONSchema, type ZodType} from 'zod'

export class ZodOpenApi {
  static readonly converter: StandardSchemaConverter = (schema, options) => {
    if (!ZodOpenApi.#isZodType(schema)) {
      return undefined
    }

    const generated: unknown = toJSONSchema(schema, {
      target: 'openapi-3.0',
      io: options.schemaType,
    })

    if (!ZodOpenApi.#isRecord(generated)) {
      return undefined
    }

    const {'~standard': _standard, $schema: _schema, $defs, definitions, ...openApiSchema} = generated
    const namedSchemas = ZodOpenApi.#schemaMap(definitions) ?? ZodOpenApi.#schemaMap($defs)

    return {
      schema: ZodOpenApi.#paramObject(schema, namedSchemas) ?? openApiSchema,
      components: namedSchemas,
    }
  }

  /** Inline object schemas whose meta id ends with `Param`, so Swagger emits one path param per property. */
  static #paramObject(schema: ZodType, namedSchemas: Record<string, unknown> | undefined) {
    const id = ZodOpenApi.#schemaId(schema)

    if (id === undefined || !id.endsWith('Param') || namedSchemas === undefined) {
      return undefined
    }

    const component = namedSchemas[id]

    return ZodOpenApi.#isObjectSchema(component) ? component : undefined
  }

  static #schemaId(schema: ZodType): string | undefined {
    const meta: unknown = schema.meta()

    if (!ZodOpenApi.#isRecord(meta) || typeof meta.id !== 'string') {
      return undefined
    }

    return meta.id
  }

  static #schemaMap(value: unknown): Record<string, unknown> | undefined {
    return ZodOpenApi.#isRecord(value) ? value : undefined
  }

  static #isZodType(value: unknown): value is ZodType {
    return ZodOpenApi.#isRecord(value) && '_zod' in value && '~standard' in value
  }

  static #isObjectSchema(
    value: unknown,
  ): value is Record<string, unknown> & {type: 'object'; properties: Record<string, unknown>} {
    return ZodOpenApi.#isRecord(value) && value.type === 'object' && ZodOpenApi.#isRecord(value.properties)
  }

  static #isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  }
}
