# `@b2b-saas-starter-kit/nest-http`

Nest HTTP delivery kit: `ApiBuilder`, global pipe/filter/interceptor, Swagger, CORS, URI versioning, `@Public()`, `@ApiRoute()`, `@Idempotent()`.

**Path:** `packages/nest-http`  
**Nx project:** `nest-http`  
**Tags:** `scope:backend`, `layer:nest-http`

Architecture: [`docs/architecture/backend.md`](../../docs/architecture/backend.md), ADR-028 / ADR-029 in [`docs/architecture/decisions.md`](../../docs/architecture/decisions.md).

## Purpose

Reusable HTTP bootstrap for Nest apps. **Not** composition (no port→adapter modules). **Not** domain. Logging goes through `LoggerLocator.get()`.

Apps import HTTP helpers from this package. Controllers pass Zod schemas from `@b2b-saas-starter-kit/contracts` directly. There is no DTO class.

Do **not** call this from `apps/api` until the composition phase.

## Allowed imports

- `@b2b-saas-starter-kit/contracts`
- `@b2b-saas-starter-kit/platform`
- `@nestjs/common`, `@nestjs/core`, `@nestjs/swagger`, `@nestjs/platform-express`, `@nestjs/serve-static`
- `helmet`, `zod`

Never import `domain`, `application`, `postgres`, `@b2b-saas-starter-kit/logger`, `pino`, or `composition`.

## Bootstrap (Phase 11 — do not wire `apps/api` yet)

```typescript
import {NestFactory} from '@nestjs/core'
import {ApiBuilder, createHttpProviders, ServeStatic} from '@b2b-saas-starter-kit/nest-http'
import {LoggerLocator} from '@b2b-saas-starter-kit/platform'

@Module({
  imports: [ServeStatic.forRoot(apiHttpConfig.staticAssets)],
  providers: [...createHttpProviders()],
})
class AppModule {}

const app = await NestFactory.create(AppModule)
await new ApiBuilder(app, apiHttpConfig)
  .useSecurity()
  .enableCors()
  .enableVersioning()
  .useGlobalPrefix()
  .enableShutdownHooks()
  .setupSwagger()
  .listen()
```

`createHttpProviders()` registers Nest `StandardSchemaValidationPipe` (`exceptionFactory` → `SchemaValidationException`), `ApiExceptionFilter`, and `StandardSchemaSerializerInterceptor` (`useClass`, so Nest can inject `Reflector`). Validation failures are **400** with raw issues in `details`. A response that fails `@SerializeOptions({schema})` throws `Serialization failed…`; the filter logs it and returns a generic **500**. Pass optional `codedErrorHttpStatuses` so duck-typed `{code, message}` errors map to HTTP status; unmapped codes become **409** and are logged at `warn`. `HttpException`s with `status >= 500` are logged and do not leak internals. CORS throws when `isProduction` is true and `corsOrigins` is empty. Helmet is skipped when `isPlainHttp` is true. URI versioning defaults to `'1'`.

`@Idempotent()` marks a mutating route that requires `Idempotency-Key`. `IdempotencyInterceptor` lives in this package; `apps/api` registers it after auth so the key is scoped by tenant or actor. The store is Postgres (`IdempotencyPort`), not Redis.

Unversioned `GET /live` (process-only), `GET /ready` (Postgres + Redis indicators), and `GET /health` (readiness alias) live in `HealthModule`. They are `VERSION_NEUTRAL`, `@Public()`, excluded from the global prefix, and skipped by access logs so orchestrator 503s do not warn-spam. See [ADR-035](../../docs/architecture/decisions.md).

`OpenApi.setup` (via `ApiBuilder.setupSwagger`) mounts Swagger UI, optional basic-auth (including `/docs-json` and `/docs-yaml`), bearer auth, and writes `openapi.json` into the static directory when `staticAssets` or `swagger.schema` is set. The document is built with `standardSchemaConverter: ZodOpenApi.converter`. `.meta({id})` names a component. A path-parameter schema whose `id` ends with `Param` is inlined so Swagger emits one parameter per property.

## Contracts in controllers

```typescript
import {HttpMethod, HttpStatus, inviteMemberInputSchema, membershipOutputSchema} from '@b2b-saas-starter-kit/contracts'
import type {InviteMemberInput} from '@b2b-saas-starter-kit/contracts'
import {ApiErrorResponses, ApiRoute, Response} from '@b2b-saas-starter-kit/nest-http'

@ApiRoute({method: HttpMethod.POST, path: 'invites', summary: 'Invite a member', operationId: 'inviteMember'})
@Response({status: HttpStatus.CREATED, description: 'Created membership', schema: membershipOutputSchema})
@ApiErrorResponses([
  {status: HttpStatus.BAD_REQUEST, description: 'Request body failed validation'},
  {status: HttpStatus.FORBIDDEN, description: 'Missing permission to invite members'},
])
async invite(@Body({schema: inviteMemberInputSchema}) body: InviteMemberInput) {}
```

## Commands

```bash
pnpm nx run nest-http:lint
pnpm nx run nest-http:typecheck
pnpm nx run nest-http:test
```
