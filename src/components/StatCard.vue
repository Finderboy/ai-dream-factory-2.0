<template>
  <div class="stat-card" :style="{ '--accent': color }">
    <div class="sc-icon"><component :is="iconComp" /></div>
    <div class="sc-body">
      <div class="sc-label">{{ label }}</div>
      <div class="sc-value">{{ value }}<span v-if="suffix" class="sc-suffix">{{ suffix }}</span></div>
      <div v-if="hint" class="sc-hint">{{ hint }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  ThunderboltOutlined,
  VideoCameraOutlined,
  CheckCircleOutlined,
  WalletOutlined,
  CloudOutlined,
  FolderOutlined,
  RocketOutlined
} from '@ant-design/icons-vue'

const props = defineProps({
  label: String,
  value: [String, Number],
  suffix: String,
  hint: String,
  color: { type: String, default: '#7c5cff' },
  icon: { type: String, default: 'thunderbolt' }
})

const iconMap = {
  thunderbolt: ThunderboltOutlined,
  video: VideoCameraOutlined,
  check: CheckCircleOutlined,
  wallet: WalletOutlined,
  cloud: CloudOutlined,
  folder: FolderOutlined,
  rocket: RocketOutlined
}
const iconComp = computed(() => iconMap[props.icon] || ThunderboltOutlined)
</script>

<style scoped>
.stat-card {
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: box-shadow 0.2s, transform 0.2s;
}
.stat-card:hover {
  box-shadow: 0 8px 22px rgba(30, 20, 80, 0.08);
  transform: translateY(-2px);
}
.sc-icon {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: color-mix(in srgb, var(--accent) 14%, white);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}
.sc-body {
  min-width: 0;
}
.sc-label {
  font-size: 12px;
  color: var(--text-sub);
}
.sc-value {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.4;
  color: var(--text-main);
}
.sc-suffix {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-sub);
  margin-left: 3px;
}
.sc-hint {
  font-size: 11px;
  color: #b0b4c2;
}
</style>
