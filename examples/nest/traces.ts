// 探针对每个请求 ID 逐项核对。课程插图用同一份事件顺序。
export const traces = {
  201: 'middleware guard start controller value end',
  422: 'middleware guard start invalid error end filter',
  403: 'middleware guard filter',
} as const
