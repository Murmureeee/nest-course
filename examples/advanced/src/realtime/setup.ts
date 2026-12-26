import { z } from 'zod'

import { openLab } from '../lab.js'
import { Board, Changes } from './board.js'
import { Events } from './events.js'
import { Gateway } from './gateway.js'

export async function startBoard() {
  const lab = await openLab([Board, Events], [Changes, Gateway])
  try {
    const acme = await lab.tenant('acme')
    const lin = await lab.actor('lin', acme)
    const create = () => lab.ticket(lin, '打印机没纸了')
    const ticket = await create()
    const path = '/api/tickets/' + ticket.id

    async function read(suffix = '') {
      const response = await fetch(lab.url + path + suffix, {
        headers: lin.headers,
        signal: AbortSignal.timeout(5000),
      })
      if (!response.ok) throw new Error('读取失败 ' + response.status)
      return z.object({ status: z.string() }).parse(await response.json()).status
    }

    async function claim() {
      const response = await lin.post(path + '/claim')
      if (!response.ok) throw new Error('领取失败 ' + response.status)
    }
    return { ...lab, acme, lin, create, ticket, path, read, claim }
  } catch (error) {
    await lab.app.close()
    throw error
  }
}

export type Demo = Awaited<ReturnType<typeof startBoard>>
