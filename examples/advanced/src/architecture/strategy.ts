import type { Command, Notices } from './review.js'

type Format = (command: Command) => string

export const personal: Format = ({ ticketId, actorId }) => `${actorId} 领取了 ${ticketId}`
export const lobby: Format = ({ ticketId }) => `${ticketId} 已有人领取`

export class Screen implements Notices {
  constructor(private readonly format: Format) {}

  async send(command: Command) {
    console.log(this.format(command))
  }
}
