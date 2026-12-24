import { Inject, Injectable } from '@nestjs/common'

import { Log, LOG, type Writer } from './log.js'

@Injectable()
export class Value {
  constructor(readonly log: Log) {}
}
@Injectable()
export class Contract {
  constructor(readonly log: Writer) {}
}
@Injectable()
export class Explicit {
  constructor(@Inject(LOG) readonly log: Writer) {}
}
