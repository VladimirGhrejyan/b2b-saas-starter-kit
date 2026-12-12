import {Controller, Res, VERSION_NEUTRAL} from '@nestjs/common'

import type {HealthOutput} from '@b2b-saas-starter-kit/contracts'
import {healthOutputSchema, HttpStatus} from '@b2b-saas-starter-kit/contracts'

import {ApiRoute} from '../decorators/api-route.decorator'
import {Public} from '../decorators/public.decorator'
import {Response} from '../decorators/response.decorator'

import {HealthAggregator} from './health.aggregator'
import {HealthRoutes} from './health.routes'
import type {HealthHttpResponse} from './health-http-response.types'

@Controller({version: VERSION_NEUTRAL})
@Public()
export class HealthController {
  constructor(private readonly health: HealthAggregator) {}

  @ApiRoute(HealthRoutes.live)
  @Response({
    status: HttpStatus.OK,
    description: 'Process is up',
    schema: healthOutputSchema,
  })
  live(): HealthOutput {
    return this.health.live()
  }

  @ApiRoute(HealthRoutes.ready)
  @Response({
    status: HttpStatus.OK,
    description: 'All dependencies are up',
    schema: healthOutputSchema,
  })
  @Response({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'One or more dependencies are down',
    schema: healthOutputSchema,
  })
  ready(@Res({passthrough: true}) response: HealthHttpResponse): Promise<HealthOutput> {
    return this.#writeReady(response)
  }

  @ApiRoute(HealthRoutes.health)
  @Response({
    status: HttpStatus.OK,
    description: 'All dependencies are up',
    schema: healthOutputSchema,
  })
  @Response({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'One or more dependencies are down',
    schema: healthOutputSchema,
  })
  healthAlias(@Res({passthrough: true}) response: HealthHttpResponse): Promise<HealthOutput> {
    return this.#writeReady(response)
  }

  async #writeReady(response: HealthHttpResponse): Promise<HealthOutput> {
    const body = await this.health.ready()

    if (body.status === 'error') {
      response.status(HttpStatus.SERVICE_UNAVAILABLE)
    }

    return body
  }
}
