// src/app.controller.ts
import { Controller, Get } from '@nestjs/common'

import { Public } from './auth/auth.decorators.js'
import { AppConfigService } from './config/config.service.js'

@Controller()
export class AppController {
  constructor(private readonly config: AppConfigService) {}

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
