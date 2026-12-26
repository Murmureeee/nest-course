import { handle, type Command, type Store } from './review.js'
import { lobby, personal, Screen } from './strategy.js'

const command: Command = { tenantId: 'desk', ticketId: 'T-42', actorId: 'Bo', action: 'claim' }

const store: Store = {
  async apply(_command, choose) {
    const change = choose({ open: true, approved: true })
    console.log('模拟保存', change)
    return change
  },
}
const format = process.argv.includes('--lobby') ? lobby : personal
await handle(command, store, new Screen(format))
