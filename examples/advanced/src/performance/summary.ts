export function summarize(samples: { ms: number; ok: boolean }[]) {
  if (samples.length === 0) throw new Error('没有测到请求')
  const ordered = samples.map((sample) => sample.ms).sort((a, b) => a - b)
  const average = ordered.reduce((a, b) => a + b, 0) / ordered.length
  const rank = Math.ceil(ordered.length * 0.95)
  return {
    average,
    p95: ordered[rank - 1],
    max: ordered.at(-1),
    failed: samples.filter((sample) => !sample.ok).length / samples.length,
  }
}
