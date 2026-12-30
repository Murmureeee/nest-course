import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

import CourseLayout from './CourseLayout.vue'
import KitDownload from './KitDownload.vue'
import LessonDiagram from './LessonDiagram.vue'
import RequestTabs from './RequestTabs.vue'

import './style.css'

export default {
  extends: DefaultTheme,
  Layout: CourseLayout,
  enhanceApp({ app }) {
    app.component('KitDownload', KitDownload)
    app.component('LessonDiagram', LessonDiagram)
    app.component('RequestTabs', RequestTabs)
  },
} satisfies Theme
