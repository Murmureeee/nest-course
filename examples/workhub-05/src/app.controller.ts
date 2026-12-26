import { Controller, Get } from '@nestjs/common'

import { Public } from './auth/auth.decorators.js'
import { Readiness } from './common/readiness.js'
import { AppConfigService } from './config/config.service.js'

@Controller()
export class AppController {
  constructor(
    private readonly config: AppConfigService,
    private readonly readiness: Readiness,
  ) {}

  @Public()
  @Get('ready')
  ready() {
    return this.readiness.check()
  }

  @Public()
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: this.config.get('APP_NAME'),
      env: this.config.get('NODE_ENV'),
    }
  }
}
