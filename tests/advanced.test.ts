import { describe, expect, it } from 'vitest'

import { type Command, handle, type Store } from '../examples/advanced/src/architecture/review.ts'
import { lobby, personal } from '../examples/advanced/src/architecture/strategy.ts'
import { ListCounter } from '../examples/advanced/src/performance/counter.ts'
import { summarize } from '../examples/advanced/src/performance/summary.ts'
import { decodeAlert } from '../examples/advanced/src/realtime/alert.ts'
import { makeInbox } from '../examples/advanced/src/realtime/frames.ts'

describe('审批通过后的领取通知', () => {
  const claim: Command = { tenantId: 'desk', ticketId: 'T-42', actorId: 'Bo', action: 'claim' }

  it('工位上看得见领取人，大厅只显示工单号', () => {
    expect(personal(claim)).toBe('Bo 领取了 T-42')
    expect(lobby(claim)).toBe('T-42 已有人领取')
  })

  it('存储层没有成功就不会通知', async () => {
    const steps: string[] = []
    const store: Store = {
      async apply(_command, choose) {
        choose({ open: true, approved: true })
        steps.push('准备保存')
        throw new Error('保存失败')
      },
    }
    const notices = {
      async send() {
        steps.push('已通知')
      },
    }
    await expect(handle(claim, store, notices)).rejects.toThrow('保存失败')
    expect(steps).toEqual(['准备保存'])
  })

  it('保存成功以后通知才失败，工单仍然已经被领取', async () => {
    let saved = false
    const store: Store = {
      async apply(_command, choose) {
        const change = choose({ open: true, approved: true })
        saved = true
        return change
      },
    }
    const notices = {
      async send() {
        throw new Error('发送失败')
      },
    }
    await expect(handle(claim, store, notices)).rejects.toThrow('发送失败')
    expect(saved).toBe(true)
  })
})

describe('SSE 按空行读取本课的单行消息', () => {
  it('完整的 JSON 后缺一行仍需等待，下一块还可以带多条消息', () => {
    const inbox = makeInbox()
    inbox.push(': hello\r\n\r\nid: 1\r\ndata: {"type":"ready"}\r')
    expect(inbox.take()).toBeUndefined()
    inbox.push('\n')
    expect(inbox.take()).toBeUndefined()
    inbox.push('\r\ndata: 2\n\ndata: 3\n\n')
    expect(inbox.take()).toBe(' {"type":"ready"}')
    expect(inbox.take()).toBe(' 2')
    expect(inbox.take()).toBe(' 3')
    expect(inbox.take()).toBeUndefined()
  })
})

describe('打印机只上报缺纸和事件编号', () => {
  const eventId = '00000000-0000-4000-8000-000000000021'
  it('读取一条格式正确的告警', () => {
    const alert = { eventId, state: 'empty' }
    expect(decodeAlert(Buffer.from(JSON.stringify(alert)))).toEqual(alert)
  })
  it('忽略错误内容和自行指定公司的消息', () => {
    expect(decodeAlert(Buffer.from('bad json'))).toBeUndefined()
    expect(
      decodeAlert(Buffer.from(JSON.stringify({ eventId, state: 'empty', tenantId: 'acme' }))),
    ).toBeUndefined()
  })
})

describe('用一组请求观察列表性能', () => {
  it('第 95 个样本和最慢的一次可以很不一样', () => {
    const samples = Array.from({ length: 99 }, () => ({ ms: 20, ok: true }))
    expect(summarize([{ ms: 2020, ok: false }, ...samples])).toEqual({
      average: 40,
      p95: 20,
      max: 2020,
      failed: 0.01,
    })
    expect(() => summarize([])).toThrow('没有测到请求')
  })

  it('两种结果分开计数，读取指标本身不增加请求数', () => {
    const counter = new ListCounter()
    counter.record(200)
    counter.record(401)
    counter.record(200)
    counter.record(500)
    const first = counter.text()
    expect(first).toContain('workhub_list_requests_total{result="ok"} 2')
    expect(first).toContain('workhub_list_requests_total{result="rejected"} 1')
    expect(first).toContain('workhub_list_requests_total{result="other"} 1')
    expect(first.endsWith('\n')).toBe(true)
    expect(counter.text()).toBe(first)
  })
})
