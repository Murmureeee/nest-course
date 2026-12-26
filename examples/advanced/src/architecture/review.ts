export type Action = 'approve' | 'claim'
export type Change = 'approved' | 'claimed'
export type State = { open: boolean; approved: boolean }
export type Command = { tenantId: string; ticketId: string; actorId: string; action: Action }

export class RuleError extends Error {}

export function decide(state: State, action: Action): Change {
  if (!state.open) throw new RuleError('工单已不可领取')
  if (action === 'approve') {
    if (state.approved) throw new RuleError('已经审批过了')
    return 'approved'
  }
  if (!state.approved) throw new RuleError('请先审批')
  return 'claimed'
}

export interface Store {
  apply(command: Command, choose: (state: State) => Change): Promise<Change>
}

export interface Notices {
  send(command: Command): Promise<void>
}

export async function handle(command: Command, store: Store, notices: Notices) {
  const result = await store.apply(command, (state) => decide(state, command.action))
  if (result === 'claimed') await notices.send(command)
  return result
}
