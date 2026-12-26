import { decide, RuleError, type State } from './review.js'

// 同事在脚本里复制了早期的领取规则，后来忘了跟着改。
function oldScript(state: State) {
  if (!state.open) throw new RuleError('工单已不可领取')
  return 'claimed'
}

function report(entry: string, claim: () => string) {
  try {
    console.log(entry, claim())
  } catch (error) {
    if (!(error instanceof RuleError)) throw error
    console.log(entry, error.message)
  }
}

const ticket: State = { open: true, approved: process.argv.includes('--approved') }
report('网页', () => decide(ticket, 'claim'))
report('脚本', () => (process.argv.includes('--old') ? oldScript(ticket) : decide(ticket, 'claim')))
