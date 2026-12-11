<template>
  <button type="button" class="video-cover" :class="{ 'pending-cover': pending }"
    :style="{ background: cover }" :aria-label="label || '播放视频'" @click="$emit('click')">
    <span class="vc-inner">
      <span v-if="emoji || $slots.placeholder" class="vc-emoji" aria-hidden="true"><slot name="placeholder">{{ emoji }}</slot></span>
      <span v-if="badge" class="vc-badge" :class="{ 'vc-badge-hd': badge === '1080P' }">{{ badge }}</span>
      <span v-if="!pending" class="vc-play" aria-hidden="true">▶</span>
      <span v-if="duration" class="vc-duration">{{ duration }}</span>
    </span>
  </button>
</template>

<script setup>
defineProps({
  cover: { type: String, default: 'linear-gradient(135deg,#b8a4ff,#7c5cff)' },
  emoji: { type: String, default: '🎬' },
  badge: { type: String, default: '' },
  duration: { type: String, default: '' },
  label: { type: String, default: '' },
  pending: Boolean
})
defineEmits(['click'])
</script>

<style scoped>
.video-cover {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
}
.video-cover:focus-visible { outline: 2px solid #7348eb; outline-offset: -3px; }
.pending-cover .vc-emoji { color: #7154ba; font-size: 34px; filter: none; }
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
.vc-badge-hd { color: #fff; background: #5733a9; font-weight: 750; letter-spacing: 0.04em; }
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
.video-cover:hover .vc-play, .video-cover:focus-visible .vc-play {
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
