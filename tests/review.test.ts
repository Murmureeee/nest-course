import { describe, expect, it } from 'vitest'

import {
  type Command,
  decide,
  handle,
  type Store,
} from '../examples/advanced/src/architecture/review.ts'

describe('审批与领取的业务规则', () => {
  it('未审批不能领取，审批通过后可以领取', () => {
    expect(() => decide({ open: true, approved: false }, 'claim')).toThrow('请先审批')
    expect(decide({ open: true, approved: false }, 'approve')).toBe('approved')
    expect(decide({ open: true, approved: true }, 'claim')).toBe('claimed')
  })

  it('重复审批、再次领取和事后补批都应被拒绝', () => {
    expect(() => decide({ open: true, approved: true }, 'approve')).toThrow('已经审批过了')
    for (const action of ['claim', 'approve'] as const) {
      expect(() => decide({ open: false, approved: true }, action)).toThrow('工单已不可领取')
    }
  })

  it('只有领取完成后才发通知，保存失败不发', async () => {
    const calls: string[] = []
    const store: Store = {
      async apply(command, choose) {
        const result = choose({ open: true, approved: command.action === 'claim' })
        calls.push('saved ' + result)
        return result
      },
    }
    const notices = {
      async send() {
        calls.push('sent')
      },
    }
    const command: Command = {
      tenantId: 'desk',
      actorId: 'lin',
      ticketId: 'T-42',
      action: 'approve',
    }
    await handle(command, store, notices)
    const claim = { ...command, action: 'claim' } as const
    await handle(claim, store, notices)
    const broken: Store = {
      async apply() {
        throw new Error('保存失败')
      },
    }
    await expect(handle(claim, broken, notices)).rejects.toThrow('保存失败')
    expect(calls).toEqual(['saved approved', 'saved claimed', 'sent'])
  })
})
