<template>
  <div class="placeholder">
    <PageBreadcrumb />
    <div class="placeholder-body">
      <div class="icon">🚧</div>
      <h2>{{ title }}</h2>
      <p>页面框架已就绪，具体功能待补充。</p>
      <p class="hint">把该页面的功能需求发给我，我来逐个实现。</p>
      <a-button type="primary" @click="$router.push('/')">返回首页</a-button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PageBreadcrumb from '../components/PageBreadcrumb.vue'

const route = useRoute()
const title = computed(() => route.meta.title || '功能页面')
</script>

<style scoped>
.placeholder {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  padding: 16px 24px;
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 12px;
}
.placeholder-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.icon {
  font-size: 48px;
}
.placeholder h2 {
  margin: 16px 0 8px;
  font-size: 22px;
}
.placeholder p {
  margin: 4px 0;
  color: var(--text-sub);
  font-size: 14px;
}
.placeholder .hint {
  margin-bottom: 20px;
  font-size: 13px;
  color: #b0b4c2;
}
</style>
