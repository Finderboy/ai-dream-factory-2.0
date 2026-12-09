<template>
  <a-breadcrumb class="page-breadcrumb" aria-label="页面路径">
    <a-breadcrumb-item>摘星AI梦工厂</a-breadcrumb-item>
    <a-breadcrumb-item v-if="route.meta.group">
      <router-link v-if="groupLink" :to="groupLink">{{ route.meta.group }}</router-link>
      <template v-else>{{ route.meta.group }}</template>
    </a-breadcrumb-item>
    <a-breadcrumb-item>
      <span aria-current="page">{{ route.meta.title || '首页' }}</span>
    </a-breadcrumb-item>
  </a-breadcrumb>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const groupLink = computed(() => {
  const overview = route.meta.groupOverview
  const currentPath = '/' + route.path.split('/').filter(Boolean).join('/')
  return currentPath === overview ? undefined : overview
})
</script>

<style scoped>
.page-breadcrumb {
  margin-bottom: 12px;
  font-size: 13px;
}
</style>
