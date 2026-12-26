import { z } from 'zod'

const Alert = z.strictObject({ eventId: z.uuid(), state: z.literal('empty') })

export function decodeAlert(payload: Buffer) {
  try {
    const data: unknown = JSON.parse(payload.toString('utf8'))
    return Alert.safeParse(data).data
  } catch {
    return undefined
  }
}
