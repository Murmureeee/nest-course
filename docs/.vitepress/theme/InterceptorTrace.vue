<script setup lang="ts">
import { computed, ref } from 'vue'

import { traces } from '../../../examples/nest/traces.ts'

const choices = [
  { code: 201, name: '创建成功', input: '编辑 · 书名 Ink', result: '写入成功，计时覆盖了控制器。' },
  {
    code: 422,
    name: '缺书名',
    input: '编辑 · 空表单',
    result: '校验失败，控制器没执行，计时仍会结束。',
  },
  {
    code: 403,
    name: '无权限',
    input: '读者 · 空表单',
    result: '守卫提前拒绝，没有开始计时，也没有结束记录。',
  },
] as const
const selected = ref<(typeof choices)[number]>(choices[0])
const steps = computed(() => traces[selected.value.code].split(' '))
</script>

<template>
  <section class="trace" aria-label="书目请求与拦截器的计时范围">
    <div class="switches" role="group" aria-label="选择请求">
      <button
        v-for="item in choices"
        :key="item.code"
        type="button"
        :aria-pressed="item.code === selected.code"
        @click="selected = item"
      >
        {{ item.name }}
      </button>
    </div>
    <div aria-live="polite" aria-atomic="true">
      <div class="request"><b>POST /api/v1/books</b><span>{{ selected.input }}</span></div>
      <div class="route">
        <div class="line"><span>分配请求 ID</span><code>middleware</code></div>
        <div class="line">
          <span>守卫{{ selected.code === 403 ? '拒绝' : '放行' }}</span><code>guard</code>
        </div>
        <div v-if="steps.includes('start')" class="clock">
          <div class="line"><span>开始计时</span><code>start</code></div>
          <div class="inside line" v-if="steps.includes('controller')">
            <span>校验通过，创建书目</span><code>controller</code>
          </div>
          <div class="inside line fail" v-else><span>字段校验失败</span><code>invalid</code></div>
          <div class="line back" v-if="steps.includes('value')">
            <span>收到返回值</span><code>value</code>
          </div>
          <div class="line back fail" v-else><span>收到异常</span><code>error</code></div>
          <div class="line back"><span>结束计时</span><code>end</code></div>
        </div>
        <div v-else class="skip">跳过拦截器、参数校验和控制器</div>
        <div class="line fail" v-if="steps.includes('filter')">
          <span>整理错误响应</span><code>filter</code>
        </div>
      </div>
      <div class="outcome"><strong>{{ selected.code }}</strong> {{ selected.result }}</div>
    </div>
  </section>
</template>

<style scoped>
.trace {
  margin: 24px 0;
  padding: 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.65;
}
.switches {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.switches button {
  padding: 9px 2px;
  border-radius: 7px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-1);
  font-weight: 600;
}
.switches button[aria-pressed='true'] {
  background: #174650;
  color: #fff;
}
.request,
.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.request {
  margin: 14px 0 10px;
  color: var(--vp-c-text-2);
}
.route {
  background: var(--vp-c-bg-soft);
  border-radius: 10px;
  padding: 8px 16px;
}
.line {
  padding: 5px 0;
}
.line span::before {
  content: '↘';
  margin-right: 8px;
  font-weight: bold;
}
.line.back span::before {
  content: '↙';
}
.line code {
  color: inherit;
  background: none;
  padding: 0;
  font-size: 13px;
}
.clock {
  padding: 6px 14px;
  margin: 5px 0;
  background: #e2f1ec;
  border: 1px solid #8fb5aa;
  border-radius: 9px;
  color: #1b514b;
}
.inside {
  background: #fff;
  padding: 10px;
  margin: 4px 0;
  border-radius: 6px;
  font-weight: 600;
}
.inside span::before {
  content: '';
  margin: 0;
}
.fail {
  color: var(--vp-c-brand-1);
}
.clock .fail {
  color: #a23c2d;
}
.skip {
  padding: 16px 8px;
  text-align: center;
  margin: 6px auto;
  border: 1px dashed var(--vp-c-text-2);
  border-radius: 8px;
  color: var(--vp-c-text-2);
}
.outcome {
  margin-top: 14px;
}
.outcome strong {
  font-size: 18px;
  margin-right: 6px;
}
@media (max-width: 520px) {
  .trace {
    padding: 12px;
  }
  .route {
    padding: 8px 10px;
  }
  .clock {
    padding: 6px 8px;
  }
  .inside {
    padding: 8px 6px;
  }
  .request {
    font-size: 13px;
  }
  .line code {
    font-size: 12px;
  }
}
</style>
