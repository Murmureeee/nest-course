// CLI、可选任务与站点共享已开放范围。此模块不读取本机档案。
export const phases = [
  { id: '01', title: '后端开发基础', count: 12 },
  { id: '02', title: 'Node.js 核心原理', count: 11 },
] as const
export const ids = phases.flatMap((phase) =>
  Array.from({ length: phase.count }, (_, i) => phase.id + '.' + String(i + 1).padStart(2, '0')),
)
