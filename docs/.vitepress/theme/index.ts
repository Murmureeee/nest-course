import { type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'

import CourseHome from './CourseHome.vue'
import InterceptorTrace from './InterceptorTrace.vue'
import LessonDiagram from './LessonDiagram.vue'
import ReadingMark from './ReadingMark.vue'
import RequestBench from './RequestBench.vue'

import './style.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'doc-after': () => h(ReadingMark) }),
  enhanceApp({ app }) {
    app.component('InterceptorTrace', InterceptorTrace)
    app.component('LessonDiagram', LessonDiagram)
    app.component('CourseHome', CourseHome)
    app.component('RequestBench', RequestBench)
  },
} satisfies Theme
