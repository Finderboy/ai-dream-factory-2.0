<template>
  <div class="video-cover" :style="{ background: cover }" @click="$emit('click')">
    <div class="vc-inner">
      <span class="vc-emoji">{{ emoji }}</span>
      <div v-if="badge" class="vc-badge">{{ badge }}</div>
      <div class="vc-play"><span>▶</span></div>
      <div v-if="duration" class="vc-duration">{{ duration }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  cover: { type: String, default: 'linear-gradient(135deg,#b8a4ff,#7c5cff)' },
  emoji: { type: String, default: '🎬' },
  badge: { type: String, default: '' },
  duration: { type: String, default: '' }
})
defineEmits(['click'])
</script>

<style scoped>
.video-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
}
.vc-inner {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vc-emoji {
  font-size: 54px;
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.18));
}
.vc-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}
.vc-play {
  position: absolute;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7c5cff;
  font-size: 13px;
  padding-left: 2px;
  opacity: 0;
  transform: scale(0.8);
  transition: all 0.2s;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}
.video-cover:hover .vc-play {
  opacity: 1;
  transform: scale(1);
}
.vc-duration {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 4px;
}
</style>
