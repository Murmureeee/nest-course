<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ src: string; caption: string; width: number }>()
const preview = ref<HTMLDialogElement>()
const enlarged = ref(false)
function expand() {
  enlarged.value = true
  preview.value?.showModal()
}
</script>

<template>
  <figure class="diagram">
    <button
      type="button"
      class="drawing"
      aria-haspopup="dialog"
      :aria-label="'放大图示，' + caption"
      @click="expand"
    >
      <img :src="src" :alt="caption" :width="Math.ceil(width * 1.16)" />
      <span aria-hidden="true"
        ><svg
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
        >
          <circle cx="8" cy="8" r="6" />
          <path d="M8 5v6m-3-3h6m-1 4 5 5" /></svg
        >放大</span
      >
    </button>
    <figcaption>{{ caption }}</figcaption>
    <dialog
      ref="preview"
      aria-label="放大图示"
      @close="enlarged = false"
      @click.self="preview?.close()"
    >
      <header>
        <span>放大图示</span><small>可滚动查看</small
        ><button type="button" autofocus @click="preview?.close()">关闭</button>
      </header>
      <div class="pan" tabindex="0" role="region" aria-label="可滚动查看全图">
        <img v-if="enlarged" :src="src" :alt="caption" :width="Math.ceil(width * 1.55)" />
      </div>
    </dialog>
  </figure>
</template>

<style scoped>
.diagram {
  margin: 24px 0;
}
.drawing {
  background: #f4f4ef;
  display: block;
  position: relative;
  width: 100%;
  cursor: zoom-in;
  border-radius: 10px;
  padding: 8px;
}
.drawing span {
  position: absolute;
  top: 8px;
  right: 10px;
  color: #31515c;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.diagram img {
  display: block;
  height: auto;
  margin: auto;
}
.drawing img {
  max-width: 100%;
}
figcaption {
  margin: 8px auto 0;
  font-size: 14px;
  line-height: 1.65;
  text-align: center;
  color: var(--vp-c-text-2);
}
dialog {
  border: 0;
  border-radius: 12px;
  margin: auto;
  padding: 0;
  max-width: 96vw;
  background: #f4f4ef;
  color: #183740;
}
dialog::backdrop {
  background: rgb(5 24 31 / 65%);
}
dialog header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 16px;
  font-weight: 600;
  border-bottom: 1px solid #dadfda;
}
dialog small {
  font-size: 13px;
  font-weight: 400;
}
dialog button {
  padding: 6px 12px;
  color: #a63323;
}
.pan {
  overflow: auto;
  max-height: 75dvh;
  max-width: 96vw;
  overscroll-behavior: contain;
}
.pan img {
  max-width: none;
}
@media (max-width: 720px) {
  .drawing {
    width: calc(100% + 24px);
    margin-inline: -12px;
    padding: 20px 0 6px;
  }
  .drawing span {
    top: 2px;
  }
  figcaption {
    text-align: left;
  }
}
</style>
