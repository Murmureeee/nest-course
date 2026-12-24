type Ticket =
  | { state: 'open' }
  | { state: 'claimed'; by: string }
  | { state: 'closed'; reason: string }
function describe(ticket: Ticket): string {
  switch (ticket.state) {
    case 'open':
      return '等人接'
    case 'claimed':
      return '交给' + ticket.by
    case 'closed':
      return ticket.reason
    default: {
      const missed: never = ticket
      throw new Error('遗漏 ' + JSON.stringify(missed))
    }
  }
}
function claim(ticket: Ticket, by: string): Ticket {
  if (ticket.state !== 'open') throw new Error('已离开待处理状态')
  return { state: 'claimed', by }
}
const taken = claim({ state: 'open' }, 'Lin')
console.log(describe(taken))
try {
  claim(taken, 'Mei')
} catch (error) {
  if (error instanceof Error) console.log(error.message)
}
