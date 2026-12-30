<script setup lang="ts">
import { getScrollOffset, useData } from 'vitepress'
import DefaultTheme, { useSidebar } from 'vitepress/theme'
import { computed, onMounted, ref, watch } from 'vue'

const { page } = useData()
const { isSidebarEnabled } = useSidebar()
const collapsed = ref(false)
const toggleLabel = computed(() => (collapsed.value ? '展开目录' : '收起目录'))

function toggleSidebar() {
  // 变宽后上方段落会重新换行，保持正在读的内容在原处。
  const offset = getScrollOffset()
  const block = [...document.querySelectorAll('.vp-doc > div > *')].find(
    (el) => el.getBoundingClientRect().bottom > offset,
  )
  const top = block?.getBoundingClientRect().top
  collapsed.value = document.documentElement.classList.toggle('sidebar-collapsed')
  if (block && top !== undefined) {
    window.scrollBy({ top: block.getBoundingClientRect().top - top, behavior: 'instant' })
  }
  try {
    localStorage.setItem('workhub:sidebar-collapsed', String(collapsed.value))
  } catch {
    // 禁用站点存储时，本次阅读仍能切换目录。
  }
}

// 只滚动目录，不影响读者通过书签定位的正文。
function showCurrentLesson() {
  const menu = document.querySelector<HTMLElement>('.VPSidebar')
  const link = menu?.querySelector('.is-active > .item > .link')
  if (!menu || !link) return
  const { top, bottom } = link.getBoundingClientRect()
  const inset = parseFloat(getComputedStyle(menu).paddingTop)
  if (top < inset || bottom > menu.clientHeight - inset) {
    menu.scrollTop += top - menu.clientHeight / 2
  }
}

onMounted(() => {
  collapsed.value = document.documentElement.classList.contains('sidebar-collapsed')
  watch(isSidebarEnabled, (desktop) => {
    // 缩放时若抽屉正打开，让 VitePress 一并解除遮罩和滚动锁。
    if (desktop) document.querySelector<HTMLElement>('.Layout > .VPBackdrop')?.click()
  })
  watch(
    [() => page.value.relativePath, isSidebarEnabled, collapsed],
    () => {
      if (isSidebarEnabled.value && collapsed.value) return
      requestAnimationFrame(showCurrentLesson)
    },
    { immediate: true, flush: 'post' },
  )
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-content-before>
      <button
        type="button"
        class="sidebar-toggle"
        :title="toggleLabel"
        :aria-label="toggleLabel"
        aria-controls="VPSidebarNav"
        :aria-expanded="!collapsed"
        @click="toggleSidebar"
      >
        <svg
          aria-hidden="true"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M9 4v16" />
          <path :d="collapsed ? 'm14 9 3 3-3 3' : 'm16 9-3 3 3 3'" />
        </svg>
      </button>
    </template>
  </DefaultTheme.Layout>
</template>
