export function decodeBudget(_text: string): number | 'syntax' | 'field' {
  throw new Error('待实现 decodeBudget')
}
export type Job =
  | { state: 'waiting' }
  | { state: 'running'; worker: string }
  | { state: 'done'; worker: string; count: number }
export type Event = { kind: 'start'; worker: string } | { kind: 'finish'; count: number }
export function advance(_job: Job, _event: Event): Job {
  throw new Error('待实现 advance')
}
export function affordable<T extends { cost: number }>(_rows: readonly T[], _budget: number): T[] {
  throw new Error('待实现 affordable')
}
export const faults = {
  BUSY: { retry: true },
  REMOVED: { retry: false },
  TIMEOUT: { retry: true },
} as const
// P34 先收紧这个暂时过宽的占位类型，再写函数。
export type Policy = Record<string, 'later' | 'stop'>
export function policy(): Policy {
  throw new Error('待实现 policy')
}
export function select(_map: Map<symbol, number>, _key: symbol): number {
  throw new Error('待实现 select')
}
