import { z } from 'zod'

export const Claim = z.strictObject({ ticketId: z.string().min(1), actor: z.string().min(1) })

export class Inbox {
  readonly messages: string[] = []

  save(claim: z.infer<typeof Claim>) {
    const text = `${claim.actor} 领取了 ${claim.ticketId}`
    this.messages.push(text)
    return { text }
  }
}
