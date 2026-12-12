import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import type {INestApplication} from '@nestjs/common'
import {Controller, Get, Module, Param} from '@nestjs/common'
import {NestFactory} from '@nestjs/core'
import type {OpenAPIObject, SchemaObject} from '@nestjs/swagger'
import {SwaggerModule} from '@nestjs/swagger'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {z} from 'zod'

import {HttpStatus} from '@b2b-saas-starter-kit/contracts'

import type {ApiHttpConfig} from '../builder/api-http-config.types'
import {Response} from '../http/decorators/response.decorator'

import {OpenApi} from './open-api'

function createConfig(overrides: Partial<ApiHttpConfig> = {}): ApiHttpConfig {
  return {
    title: 'Test API',
    port: 3000,
    isProduction: false,
    corsOrigins: ['http://localhost:4200'],
    ...overrides,
  }
}

describe('OpenApi', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does not set up Swagger when disabled', () => {
    const setup = vi.spyOn(SwaggerModule, 'setup').mockImplementation(() => undefined)
    const app = {use: vi.fn()} as unknown as INestApplication

    OpenApi.setup(app, createConfig({swagger: {enabled: false}}))

    expect(setup).not.toHaveBeenCalled()
  })

  it('writes the OpenAPI schema and enables bearer auth persistence', () => {
    const outputDirectory = mkdtempSync(join(tmpdir(), 'openapi-'))
    const document = {
      openapi: '3.0.0',
      info: {title: 'Test API', version: '1'},
      paths: {},
    } as OpenAPIObject

    vi.spyOn(SwaggerModule, 'createDocument').mockReturnValue(document)
    const setup = vi.spyOn(SwaggerModule, 'setup').mockImplementation(() => undefined)
    const app = {use: vi.fn()} as unknown as INestApplication

    try {
      OpenApi.setup(
        app,
        createConfig({
          swagger: {
            enabled: true,
            path: '/docs',
            schema: {outputDirectory, filename: 'openapi.json'},
          },
        }),
      )

      expect(setup).toHaveBeenCalledWith(
        '/docs',
        app,
        expect.anything(),
        expect.objectContaining({
          customSwaggerUiPath: expect.stringMatching(/swagger-ui-dist$/),
          swaggerOptions: {persistAuthorization: true},
        }),
      )
      expect(JSON.parse(readFileSync(join(outputDirectory, 'openapi.json'), 'utf8'))).toMatchObject({
        info: {title: 'Test API'},
      })
    } finally {
      rmSync(outputDirectory, {recursive: true, force: true})
    }
  })

  it('throws when schema output is requested without a directory', () => {
    vi.spyOn(SwaggerModule, 'createDocument').mockReturnValue({
      openapi: '3.0.0',
      info: {title: 'Test API', version: '1'},
      paths: {},
    })
    vi.spyOn(SwaggerModule, 'setup').mockImplementation(() => undefined)

    expect(() => {
      OpenApi.setup({use: vi.fn()} as unknown as INestApplication, createConfig({swagger: {enabled: true, schema: {}}}))
    }).toThrow(/schema output requires/)
  })

  it('builds a Nest document from Zod schemas with refs, nullable strings, and inline path params', async () => {
    const outputDirectory = mkdtempSync(join(tmpdir(), 'openapi-zod-'))
    const app = await NestFactory.create(
      OpenApiZodProbeModule,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment -- options class is type-only
      {logger: false},
    )

    try {
      OpenApi.setup(
        app,
        createConfig({
          swagger: {
            enabled: true,
            schema: {outputDirectory, filename: 'openapi.json'},
          },
        }),
      )

      const document = JSON.parse(readFileSync(join(outputDirectory, 'openapi.json'), 'utf8')) as OpenAPIObject
      const operation = document.paths?.['/widgets/{id}']?.get
      const widget = document.components?.schemas?.WidgetOutput
      const nickname = isSchemaObject(widget) ? widget.properties?.nickname : undefined
      const tags = isSchemaObject(widget) ? widget.properties?.tags : undefined
      const idParameter = operation?.parameters?.find(
        (parameter) => isPathParameter(parameter) && parameter.name === 'id',
      )

      expect(document.openapi).toMatch(/^3\./)
      expect(operation?.responses?.[String(HttpStatus.OK)]).toMatchObject({
        content: {
          'application/json': {
            schema: {$ref: '#/components/schemas/WidgetOutput'},
          },
        },
      })
      expect(isOpenApiNullableString(isSchemaObject(nickname) ? nickname : undefined)).toBe(true)
      expect(tags).toMatchObject({items: {$ref: '#/components/schemas/Tag'}})
      expect(idParameter).toMatchObject({in: 'path', required: true, schema: {type: 'string'}})
      expect(JSON.stringify(idParameter)).not.toContain('#/components/schemas/WidgetIdParam')
    } finally {
      await app.close()
      rmSync(outputDirectory, {recursive: true, force: true})
    }
  })
})

const tagSchema = z.string().meta({id: 'Tag', description: 'Tag'})

const widgetOutputSchema = z
  .object({
    email: z.email(),
    nickname: z.string().nullable(),
    tags: z.array(tagSchema),
  })
  .meta({id: 'WidgetOutput', description: 'Widget'})

const widgetIdParamSchema = z
  .object({id: z.uuid()})
  .meta({id: 'WidgetIdParam', description: 'Path parameter identifying a widget'})

@Controller('widgets')
class OpenApiZodProbeController {
  @Get(':id')
  @Response({status: HttpStatus.OK, description: 'Widget', schema: widgetOutputSchema})
  get(@Param({schema: widgetIdParamSchema}) _params: {id: string}): {
    email: string
    nickname: string | null
    tags: string[]
  } {
    return {email: 'dev@example.com', nickname: null, tags: []}
  }
}

@Module({controllers: [OpenApiZodProbeController]})
class OpenApiZodProbeModule {}

function isPathParameter(value: unknown): value is {name: string; in: string} {
  return typeof value === 'object' && value !== null && 'name' in value && 'in' in value
}

function isSchemaObject(value: unknown): value is SchemaObject {
  return typeof value === 'object' && value !== null && !('$ref' in value)
}

function isOpenApiNullableString(schema: SchemaObject | undefined): boolean {
  if (schema === undefined) {
    return false
  }

  if (schema.nullable === true && (schema.type === 'string' || schema.type === undefined)) {
    return true
  }

  if (Array.isArray(schema.type) && schema.type.includes('string') && schema.type.includes('null')) {
    return true
  }

  return (
    Array.isArray(schema.anyOf) &&
    schema.anyOf.some((item) => isSchemaObject(item) && item.type === 'string') &&
    schema.anyOf.some((item) => isSchemaObject(item) && item.type === 'null')
  )
}
