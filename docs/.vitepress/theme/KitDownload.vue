<script setup lang="ts">
import { withBase } from 'vitepress'

const href = withBase('/downloads/create-nest-kit-1.0.0.tgz')
</script>

<template>
  <a :href="href" download><slot>下载 CLI 安装包</slot></a>
</template>
