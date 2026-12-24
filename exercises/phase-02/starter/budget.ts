// 只保留公开签名。请从 01-budget 的第一个可观察行为开始。
export async function runBatch<T>(
  _tasks: readonly (() => Promise<T>)[],
  _limit: number,
): Promise<T[]> {
  throw new Error('待实现 runBatch')
}
