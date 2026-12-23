import { ref, onMounted } from 'vue'

import type { summary } from '../../../scripts/records.ts'

type Summary = ReturnType<typeof summary>
const progress = ref<Summary>()
const error = ref(false)
const local = import.meta.env.DEV
async function sync(id?: string) {
  if (!local) return
  try {
    const res = await fetch('/__study/' + (id ?? 'summary'), {
      method: id ? 'POST' : 'GET',
      headers: { 'x-study': '1' },
    })
    if (!res.ok) throw new Error('学习记录暂不可用')
    const data: unknown = await res.json()
    if (!data || typeof data !== 'object' || !('states' in data) || !Array.isArray(data.states))
      throw new Error('学习记录格式错误')
    progress.value = data as Summary
    error.value = false
  } catch {
    error.value = true
  }
}
export function useProgress() {
  onMounted(() => sync())
  return { progress, sync, error, local }
}
