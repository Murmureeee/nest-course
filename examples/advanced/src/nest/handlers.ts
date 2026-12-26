import { Injectable } from '@nestjs/common'

import { Channel, type Notice, NoticeChannel } from './channels.js'

@Injectable()
@Channel('print')
export class Print extends NoticeChannel {
  async send(data: Notice) {
    console.log('print 收到', data.ticketId)
  }
}

@Injectable()
@Channel('local')
export class Local extends NoticeChannel {
  readonly received: Notice[] = []

  async send(data: Notice) {
    this.received.push(data)
  }
}

@Injectable()
@Channel('local')
export class AnotherLocal extends Local {}
