import { Injectable } from '@nestjs/common'

import type { Log } from './log.js'

@Injectable()
export class Typed {
  constructor(readonly log: Log) {}
}
