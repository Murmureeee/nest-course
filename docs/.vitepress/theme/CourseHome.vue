<script setup lang="ts">
import { withBase } from 'vitepress'
import { computed } from 'vue'

import { ids } from '../../../scripts/chapters.ts'
import RequestBench from './RequestBench.vue'
import { useProgress } from './useProgress.ts'
const { progress, local, error } = useProgress()
const current = computed(() => (progress.value ? progress.value.next : '01.01'))
const lessonUrl = computed(() =>
  withBase(
    current.value
      ? '/courses/' + current.value.replace('.', '/') + '.html'
      : '/assessments/phase-03.html',
  ),
)
const parts = [
  ['01', '从浏览器走到服务端', 'HTTP、进程、路由与独立练习', '/roadmap/01'],
  ['02', 'Node.js 核心原理', '事件循环、背压与可中断下载', '/roadmap/02'],
  ['03', 'TypeScript 进阶与元编程', '先读 01～08，做完 04 再回 03.09', '/roadmap/03'],
  ['04', 'NestJS 基础开发', '从健康检查到内存用户模块', '/roadmap/04'],
  ['05', '源码与 Mini NestJS', '完成 03.09 后对照框架实现', '/roadmap/05'],
  ['06 — 10', '构建 WorkHub', '数据库、身份、权限与工单协作', '/roadmap/06'],
  ['11 — 15', '把服务带到生产环境', '并发、监控、部署与架构演进', '/roadmap/11'],
  ['16 + 毕业', '沉淀自己的后端脚手架', '命令行工具与 NestJS 工程生成', '/roadmap/16'],
] as const
</script>
<template>
  <main class="course">
    <section class="opening">
      <div class="intro">
        <p class="chapter-label">阶段 01 — 04　/　HTTP、Node.js、TypeScript 与 NestJS</p>
        <h1>从一条请求<br />走进 <em>NestJS</em></h1>
        <p class="lead">
          查不到用户，和连不上服务器，页面上有什么区别？第一课在网页里试一试。无需安装工具，也不用先会写代码。
        </p>
        <div class="actions">
          <a class="lesson-link" :href="lessonUrl">{{
            current ? (current === '01.01' ? '开始第一课' : '继续学习 ' + current) : '阶段考核'
          }}</a><a class="syllabus" :href="withBase('/roadmap/')">查看完整大纲</a>
        </div>
        <div class="progress-area" v-if="local && progress">
          <div class="ticks"><i v-for="s in progress.states" :key="s.id" :class="s.state"></i></div>
          已读 {{ progress.read }} / {{ progress.states.length }}　已验收 {{ progress.passed }} /
          {{ progress.states.length }}
        </div>
        <p v-else class="progress-area">
          {{
            error
              ? '使用 pnpm learn 查看本地学习进度'
              : '已开放 ' + ids.length + ' 课，课末提供本机进度记录命令'
          }}
        </p>
      </div>
      <RequestBench />
    </section>
    <section class="trails">
      <header>
        <h2>学习路径</h2>
        <a :href="withBase('/guide/')">环境与使用指南</a>
      </header>
      <a v-for="part in parts" :key="part[0]" :href="withBase(part[3] + '.html')" class="trail"
        ><span>{{ part[0] }}</span><strong>{{ part[1] }}</strong><span>{{ part[2] }}</span
        ><small>{{
          ['01', '02', '03', '04'].includes(part[0]) ? '进入教材' : '查看大纲'
        }}</small></a
      >
    </section>
  </main>
</template>
