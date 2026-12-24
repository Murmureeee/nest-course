<script setup lang="ts">
import { withBase } from 'vitepress'
import { computed } from 'vue'

import RequestBench from './RequestBench.vue'
import { useProgress } from './useProgress.ts'
const { progress, local, error } = useProgress()
const current = computed(() => (progress.value ? progress.value.next : '01.01'))
const lessonUrl = computed(() =>
  withBase(
    current.value
      ? '/courses/01/' + current.value.slice(-2) + '.html'
      : '/assessments/phase-01.html',
  ),
)
const parts = [
  ['01', '从浏览器走到服务端', 'HTTP、进程、路由与独立练习', '/roadmap/01'],
  ['02 — 05', '理解 NestJS 的运行机制', 'Node.js、元编程与 Mini NestJS', '/roadmap/02'],
  ['06 — 10', '构建 WorkHub', '数据库、身份、权限与工单协作', '/roadmap/06'],
  ['11 — 15', '把服务带到生产环境', '并发、监控、部署与架构演进', '/roadmap/11'],
  ['16 + 毕业', '沉淀自己的后端脚手架', '命令行工具与 NestJS 工程生成', '/roadmap/16'],
]
</script>
<template>
  <main class="course">
    <section class="opening">
      <div class="intro">
        <p class="chapter-label">第一阶段　/　后端开发基础</p>
        <h1>从一条请求<br />走进 <em>NestJS</em></h1>
        <p class="lead">
          亲手写一个 HTTP
          服务，跟踪它如何处理输入、保存数据和返回错误。在本机完成实验、练习和自评，无需 AI 或账号。
        </p>
        <div class="actions">
          <a class="lesson-link" :href="lessonUrl">{{
            current ? (current === '01.01' ? '开始第一课' : '继续学习 ' + current) : '阶段考核'
          }}</a><a class="syllabus" :href="withBase('/roadmap/')">查看完整大纲</a>
        </div>
        <div class="progress-area" v-if="local && progress">
          <div class="ticks"><i v-for="s in progress.states" :key="s.id" :class="s.state"></i></div>
          已读 {{ progress.read }} / 12　已验收 {{ progress.passed }} / 12
        </div>
        <p v-else class="progress-area">
          {{
            error
              ? '使用 pnpm learn 查看本地学习进度'
              : '第一阶段共 12 课，课末提供本机进度记录命令'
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
        ><small>{{ part[0] === '01' ? '进入教材' : '查看大纲' }}</small></a
      >
    </section>
  </main>
</template>
