import { useData, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, onMounted, watch } from 'vue'

import KitDownload from './KitDownload.vue'
import LessonDiagram from './LessonDiagram.vue'
import RequestTabs from './RequestTabs.vue'

import './style.css'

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

export default {
  extends: DefaultTheme,
  Layout: {
    setup() {
      const { page } = useData()
      onMounted(() => {
        watch(
          () => page.value.relativePath,
          () => requestAnimationFrame(showCurrentLesson),
          { immediate: true, flush: 'post' },
        )
      })
      return () => h(DefaultTheme.Layout)
    },
  },
  enhanceApp({ app }) {
    app.component('KitDownload', KitDownload)
    app.component('LessonDiagram', LessonDiagram)
    app.component('RequestTabs', RequestTabs)
  },
} satisfies Theme
