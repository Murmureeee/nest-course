import { type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

import LessonDiagram from './LessonDiagram.vue'
import RequestBench from './RequestBench.vue'

import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('LessonDiagram', LessonDiagram)
    app.component('RequestBench', RequestBench)
  },
} satisfies Theme
