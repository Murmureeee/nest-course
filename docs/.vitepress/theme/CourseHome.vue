<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed } from 'vue'

import { useProgress } from './useProgress.ts'

interface Lesson {
  id: string
  heading: string
  link: string
}
const { frontmatter } = useData()
const { progress, error } = useProgress()
const next = computed(() =>
  (frontmatter.value['course'] as Lesson[]).find((row) => row.id === progress.value?.next),
)
</script>

<template>
  <p v-if="error">
    暂时无法读取本机进度。请查看<a :href="withBase('/guide/practice.html#记录进度')">进度说明</a>。
  </p>
  <div v-else-if="progress?.read" class="progress-area">
    <a v-if="next" :href="withBase(next.link + '.html')"
      >继续学习 {{ next.id }}　{{ next.heading }}</a
    >
    <a v-else :href="withBase('/roadmap/')">复盘与后续大纲</a>
    <span
      >已读 {{ progress.read }} / {{ progress.states.length }}　已验收 {{ progress.passed }} /
      {{ progress.states.length }}</span
    >
  </div>
</template>

<style scoped>
.progress-area {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 24px;
  margin: 18px 0;
  padding: 16px 20px;
  background: var(--vp-c-bg-soft);
  border-radius: 8px;
}
.progress-area span {
  font-size: 14px;
  color: var(--vp-c-text-2);
}
</style>
