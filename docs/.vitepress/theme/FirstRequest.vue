<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import { initialUsers, readUsers } from '../../../examples/http/users.ts'

const users = initialUsers()
const member = shallowRef('1')
const running = shallowRef(true)
const path = computed(() => '/api/v1/users/' + member.value)
const response = computed(() =>
  running.value ? readUsers(users, new URL(path.value, 'https://example.org'), 'demo-01') : null,
)
</script>

<template>
  <section class="first-request" aria-label="第一次请求">
    <div class="controls">
      <div role="group" aria-label="选择用户">
        <button
          v-for="id in ['1', '2', '99']"
          :key="id"
          type="button"
          :aria-pressed="id === member"
          @click="member = id"
        >
          用户 {{ id }}
        </button>
      </div>
      <button type="button" class="switch" @click="running = !running">
        {{ running ? '停止服务' : '启动服务' }}
      </button>
    </div>
    <div class="trace" role="status" aria-atomic="true">
      <div><span>客户端发出</span><b>GET {{ path }}</b></div>
      <div>
        <span>服务端</span>{{ running ? '正在运行，查找编号 ' + member : '已停止，无法连接' }}
      </div>
      <div class="result" :class="{ failed: response?.status !== 200 }">
        <span>客户端收到</span>
        <template v-if="!response"
          ><strong>没有收到 HTTP 响应</strong>连接失败，没有状态码。</template
        >
        <template v-else-if="'name' in response.body">
          <strong>{{ response.status }} · 找到用户</strong>姓名为 {{ response.body.name }}。
        </template>
        <template v-else-if="'code' in response.body">
          <strong>{{ response.status }} · 用户不存在</strong>服务端回复了 {{ response.body.code }}。
        </template>
      </div>
    </div>
    <small>网页模拟 · 每次点选都重新尝试一次，不会启动或关闭电脑上的程序。</small>
  </section>
</template>

<style scoped>
.first-request {
  margin: 20px 0;
  background: #102f38;
  border-radius: 14px;
  padding: clamp(16px, 4vw, 24px);
  color: #edf5ed;
  font-size: 15px;
}
.controls,
.controls div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.controls {
  justify-content: space-between;
  margin-bottom: 18px;
}
.controls button {
  border-radius: 6px;
  padding: 9px 12px;
  background: #25454c;
  font-size: 14px;
}
.controls .switch {
  border: 1px solid #79969b;
  background: transparent;
}
.controls button:hover {
  background: #40616a;
}
.controls button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.controls button[aria-pressed='true'] {
  color: #15343d;
  background: #f8ecd6;
  font-weight: 600;
}
.trace div {
  border-top: 1px solid #34565e;
  padding: 12px 0;
  display: grid;
  grid-template-columns: 6.5em 1fr;
  overflow-wrap: anywhere;
}
.trace span {
  grid-row: span 2;
}
.trace span,
small {
  color: #b6cecb;
}
.trace b {
  font: 14px/24px var(--vp-font-family-mono);
}
.result strong {
  color: #8fe5bf;
  font-size: 17px;
}
.failed strong {
  color: #ffae80;
}
@media (max-width: 540px) {
  .trace div {
    grid-template-columns: 1fr;
  }
  .trace span {
    font-size: 13px;
  }
}
</style>
