<script setup lang="ts">
import { useData } from 'vitepress'
import { computed } from 'vue'

import { ids } from '../../../scripts/chapters.ts'
import { useProgress } from './useProgress.ts'
const { page } = useData()
const id = computed(() => ids.find((key) => page.value.title.startsWith(key + ' ')))
const { progress, sync, error, local } = useProgress()
const entry = computed(() => progress.value?.states.find((row) => row.id === id.value))
</script>
<template>
  <section v-if="id" class="read-mark" aria-live="polite">
    <div>
      <strong>学习记录 · {{ id }}</strong>
      <p>{{ local ? '验收和掌握等级需另行记录。' : '读完后，在自己的学习仓库运行这条命令。' }}</p>
    </div>
    <span v-if="error">请用 pnpm learn 检查本地记录</span>
    <span v-else-if="!local">pnpm learn {{ id }} read</span>
    <button v-else-if="entry?.state === 'unread'" type="button" @click="sync(id)">标记已读</button>
    <span v-else-if="entry">{{
      entry.state === 'pass'
        ? '已验收 · 等级 ' + entry.level
        : entry.state === 'practice'
          ? '已练习'
          : '已读'
    }}</span>
  </section>
</template>
