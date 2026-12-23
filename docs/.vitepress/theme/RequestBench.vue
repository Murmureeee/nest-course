<script setup lang="ts">
import { computed, ref } from 'vue'

import { initialUsers, readUsers } from '../../../examples/http/users.ts'
const choices = [
  { text: '读取用户', path: '/api/v1/users/1' },
  { text: '翻到第二页', path: '/api/v1/users?page=2&pageSize=1' },
  { text: '查无此人', path: '/api/v1/users/99' },
  { text: '非法页码', path: '/api/v1/users?page=0' },
]
const index = ref(0)
const path = computed(() => choices[index.value]?.path ?? '/api/v1/health')
const result = computed(() =>
  readUsers(initialUsers(), new URL(path.value, 'https://example.org'), 'demo-01'),
)
</script>
<template>
  <section class="bench" aria-label="HTTP 请求实验台">
    <header>
      <span class="small-track"><i></i> 请求实验台</span><span>本地模拟</span>
    </header>
    <div class="bench-choices">
      <button
        type="button"
        v-for="(choice, i) in choices"
        :key="choice.text"
        :aria-pressed="index === i"
        @click="index = i"
      >
        {{ choice.text }}
      </button>
    </div>
    <div class="req-path"><b>GET</b> {{ path }}</div>
    <svg viewBox="0 0 420 56" role="img" aria-label="请求经过路由处理，返回响应">
      <path
        d="M16 30 H142 L159 13 H252 L269 30 H402 M142 30 L159 47 H252 L269 30"
        fill="none"
        stroke="#527579"
        stroke-width="1.5"
      />
      <path
        :d="
          result.status === 200
            ? 'M16 30 H142 L159 13 H252 L269 30 H402'
            : 'M16 30 H142 L159 47 H252 L269 30 H402'
        "
        fill="none"
        :stroke="result.status === 200 ? '#88e5bf' : '#ffae80'"
        stroke-width="2.8"
      />
      <circle cx="16" cy="30" r="5" fill="#fcf0d9" />
      <circle cx="402" cy="30" r="5" :fill="result.status === 200 ? '#88e5bf' : '#ffae80'" />
      <text x="205" y="34" fill="#f1f2ed" text-anchor="middle" font-size="12">路由匹配</text>
    </svg>
    <div aria-live="polite" class="bench-out">
      <strong :class="{ fail: result.status !== 200 }"
        >{{ result.status }}
        {{
          result.status === 200 ? 'OK' : result.status === 400 ? 'Bad Request' : 'Not Found'
        }}</strong
      >
      <pre>{{ JSON.stringify(result.body, null, 2) }}</pre>
    </div>
  </section>
</template>
