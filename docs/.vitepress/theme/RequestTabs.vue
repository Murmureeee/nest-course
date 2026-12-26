<script lang="ts">
import { nextTick, onMounted, shallowRef, useId, useTemplateRef } from 'vue'

// 同一页的所有请求示例共享选择，静态构建时默认展示命令行。
const modes = ['cli', 'gui'] as const
type Mode = (typeof modes)[number]
const preference = 'workhub:request-mode'
const active = shallowRef<Mode>('cli')
let restored = false
</script>

<script setup lang="ts">
defineProps<{ shell?: string }>()
const id = useId()
const tabs = useTemplateRef('tabs')

onMounted(() => {
  if (restored) return
  restored = true
  try {
    if (localStorage.getItem(preference) === 'gui') active.value = 'gui'
  } catch {
    // 浏览器禁用站点存储时，仍可在本次阅读中切换。
  }
})

async function select(mode: Mode) {
  const bar = tabs.value
  if (!bar || mode === active.value) return
  const top = bar.getBoundingClientRect().top
  active.value = mode
  try {
    localStorage.setItem(preference, mode)
  } catch {
    // 存储不可用时沿用内存里的选择。
  }
  await nextTick()
  bar.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
  // 上方示例一起切换后高度可能变化，让当前选项卡留在原处。
  window.scrollBy({ top: bar.getBoundingClientRect().top - top, behavior: 'instant' })
}
</script>

<template>
  <div class="request-tabs">
    <div
      ref="tabs"
      class="tab-bar"
      role="tablist"
      aria-label="发送请求的方式"
      @keydown.left.right.prevent="select(active === 'cli' ? 'gui' : 'cli')"
      @keydown.home.prevent="select('cli')"
      @keydown.end.prevent="select('gui')"
    >
      <button
        v-for="mode in modes"
        :id="id + '-tab-' + mode"
        :key="mode"
        type="button"
        role="tab"
        :aria-selected="active === mode"
        :aria-controls="id + '-panel-' + mode"
        :tabindex="active === mode ? 0 : -1"
        @click="select(mode)"
      >
        {{ mode === 'cli' ? '命令行 ' + (shell ?? 'curl') : 'Bruno / Apifox / Postman' }}
      </button>
    </div>
    <div
      v-for="mode in modes"
      v-show="mode === active"
      :id="id + '-panel-' + mode"
      :key="mode"
      role="tabpanel"
      class="tab-panel"
      :aria-labelledby="id + '-tab-' + mode"
      tabindex="0"
    >
      <slot :name="mode === 'cli' ? 'default' : 'gui'" />
    </div>
  </div>
</template>

<style scoped>
.request-tabs {
  margin: 20px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
}
.tab-bar {
  display: flex;
  gap: 20px;
  padding: 0 16px;
  border-bottom: 1px solid var(--vp-c-divider);
  border-radius: 8px 8px 0 0;
  background: var(--vp-c-bg-soft);
}
.tab-bar button {
  min-height: 44px;
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  font-size: 14px;
  line-height: 1.45;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
.tab-bar button:hover,
.tab-bar button[aria-selected='true'] {
  color: var(--vp-c-brand-1);
}
.tab-bar button[aria-selected='true'] {
  border-color: currentColor;
}
.request-tabs :focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
.tab-panel {
  padding: 16px;
  overflow-wrap: anywhere;
}
.tab-panel :deep(> :first-child) {
  margin-top: 0;
}
.tab-panel :deep(> :last-child) {
  margin-bottom: 0;
}
.tab-panel :deep(div[class*='language-']) {
  margin-inline: 0;
  border-radius: 6px;
}
.tab-panel :deep(.language-json.line-numbers-mode) {
  padding-left: 0;
}
.tab-panel :deep(.language-json .line-numbers-wrapper) {
  display: none;
}
.tab-panel :deep(.language-json pre code) {
  padding-inline: 14px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (max-width: 480px) {
  .tab-bar {
    gap: 12px;
    padding: 0 10px;
  }
  .tab-bar button {
    font-size: 13px;
  }
  .tab-panel {
    padding: 12px 10px;
  }
}
</style>
