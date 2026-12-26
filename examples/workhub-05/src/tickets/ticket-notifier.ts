import { Injectable } from '@nestjs/common'

export interface TicketEvent {
  type: 'created' | 'claimed'
  ticketId: string
  actorId: string
  tenantId: string
}

export interface TicketNotifier {
  notify(event: TicketEvent): void | Promise<void>
}

export const TICKET_NOTIFIER = Symbol('TICKET_NOTIFIER')

@Injectable()
export class ConsoleTicketNotifier implements TicketNotifier {
  notify(event: TicketEvent): void {
    console.log(`[WorkHub Notify] ${event.type} ticket #${event.ticketId} by ${event.actorId}`)
  }
}

@Injectable()
export class InMemoryTicketNotifier implements TicketNotifier {
  readonly events: TicketEvent[] = []

  notify(event: TicketEvent): void {
    this.events.push(event)
  }
}
