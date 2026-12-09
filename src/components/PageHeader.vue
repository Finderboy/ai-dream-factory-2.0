<template>
  <header>
    <PageBreadcrumb />
    <div class="page-header">
      <div class="ph-left">
        <div class="ph-title-line">
          <h1 class="ph-title">{{ title }}</h1>
          <a-tag v-if="tag" :color="tagColor || '#7c5cff'" class="ph-tag">{{ tag }}</a-tag>
        </div>
        <p v-if="desc" class="ph-desc">{{ desc }}</p>
      </div>
      <div class="ph-actions">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<script setup>
import PageBreadcrumb from './PageBreadcrumb.vue'

defineProps({
  title: { type: String, required: true },
  desc: { type: String, default: '' },
  tag: { type: String, default: '' },
  tagColor: { type: String, default: '' }
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.ph-title-line {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ph-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--text-main);
}
.ph-tag {
  margin: 0;
}
.ph-desc {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-sub);
  line-height: 1.6;
}
.ph-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
</style>
