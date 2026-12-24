// CLI、可选任务与站点共享已开放范围。此模块不读取本机档案。
export const phases = [
  { id: '01', title: '后端开发基础', count: 12 },
  { id: '02', title: 'Node.js 核心原理', count: 11 },
  { id: '03', title: 'TypeScript 进阶与元编程', count: 9 },
  { id: '04', title: 'NestJS 基础开发', count: 10 },
] as const
export const catalogIds = phases.flatMap((phase) =>
  Array.from({ length: phase.count }, (_, i) => phase.id + '.' + String(i + 1).padStart(2, '0')),
)
// 课号用于定位。先用 Nest 的提供者，再回到自制容器。
export const ids = [...catalogIds.filter((id) => id !== '03.09'), '03.09']
