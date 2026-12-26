import { type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

import LessonDiagram from './LessonDiagram.vue'

import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('LessonDiagram', LessonDiagram)
  },
} satisfies Theme
