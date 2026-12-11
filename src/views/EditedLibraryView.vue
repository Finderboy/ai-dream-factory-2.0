<template>
  <div class="page">
    <PageHeader title="剪辑视频集" tag="成片输出" tag-color="#ff7a9c"
      desc="查看轨道剪辑后的成片，可播放、发布或继续剪辑。" />

    <div class="hero-card">
      <div class="hero-left">
        <div class="hero-icon"><ScissorOutlined /></div>
        <div>
          <div class="hero-title">轨道剪辑成片库</div>
          <div class="hero-desc">共 {{ editedVideos.length }} 条精剪视频</div>
        </div>
      </div>
      <a-button type="primary" @click="$router.push('/recreate')"><ScissorOutlined /> 去二次创作</a-button>
    </div>

    <div class="library-card">
      <div class="library-toolbar">
        <VideoViewToggle v-model="viewMode" />
      </div>
      <ul class="video-grid" :class="{ 'video-list': viewMode === 'list' }">
        <li v-for="v in videos" :key="v.id" class="video-card">
          <VideoCover :cover="`url(${v.poster}) center / cover`" emoji="" :badge="v.resolution || v.quality"
            :duration="v.duration" :label="'播放 ' + v.title" @click="openVideo(v)" />
          <div class="card-body">
            <div class="vb-title">{{ v.title }}</div>
            <div class="vb-meta">
              <span class="vb-tracks"><CodeSandboxOutlined aria-hidden="true" /> {{ v.tracks }} 条轨道</span>
              <span class="vb-date">{{ v.date }}</span>
            </div>
            <div class="vb-actions">
              <a-button type="link" size="small" @click="openVideo(v)">播放</a-button>
              <a-button type="link" size="small" @click="$router.push('/publish')">发布</a-button>
              <a-button type="link" size="small" @click="$router.push('/recreate')">继续剪辑</a-button>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <a-modal v-model:open="playVisible" :title="playVideo?.title" width="640px" :footer="null">
      <video v-if="playVideo" :key="playVideo.id" class="player-screen" :poster="playVideo.poster"
        :src="playVideo.sampleSrc" :aria-label="playVideo.title" controls playsinline preload="metadata" />
      <div v-if="playVideo" class="player-track">
        <div class="pt-label">轨道预览（{{ playVideo?.tracks }} 条）</div>
        <div v-for="i in playVideo?.tracks" :key="i" class="pt-row">
          <span class="pt-num">轨道 {{ i }}</span>
          <div class="pt-bar" :style="{ width: `${90 - i * 8}%` }" />
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ScissorOutlined, CodeSandboxOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoCover from '../components/VideoCover.vue'
import VideoViewToggle from '../components/VideoViewToggle.vue'
import { editedVideos } from '../data/mock'

const sampleClips = { 1: 'studio', 2: 'office' }
const videos = editedVideos.map((video) => {
  const sample = `/assets/materials/${sampleClips[video.id]}`
  return { ...video, poster: `${sample}.webp`, sampleSrc: `${sample}.mp4` }
})
const viewMode = ref('cards')
const playVisible = ref(false)
const playVideo = ref(null)
const openVideo = (v) => { playVideo.value = v; playVisible.value = true }
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.hero-card { background: linear-gradient(110deg, #ff9e86, #ff7a9c 60%, #f06292); color: #fff; border-radius: 12px; padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.hero-left { display: flex; align-items: center; gap: 14px; }
.hero-icon { width: 46px; height: 46px; border-radius: 12px; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 22px; }
.hero-title { font-size: 17px; font-weight: 700; }
.hero-desc { font-size: 12px; opacity: 0.9; margin-top: 4px; }
.hero-card :deep(.ant-btn-primary) { background: #fff; color: #ff6b8a; border: 0; }
.library-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px 24px; }
.library-toolbar { display: flex; justify-content: flex-end; margin-bottom: 16px; }
.video-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.video-card { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; transition: box-shadow 0.2s, transform 0.2s; }
.video-card:hover { box-shadow: 0 8px 22px rgba(30,20,80,0.1); transform: translateY(-2px); }
.video-card :deep(.video-cover) { border-radius: 0; aspect-ratio: 16 / 10; }
.card-body { padding: 10px 12px 12px; }
.vb-title { font-size: 13px; font-weight: 600; }
.vb-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.vb-date { font-size: 10px; color: var(--text-sub); }
.vb-tracks { font-size: 11px; color: var(--text-sub); }
.vb-actions { display: flex; margin: 6px -8px -6px; }
.vb-actions .ant-btn { font-size: 12px; padding: 0 8px; }
.video-grid.video-list { grid-template-columns: minmax(0, 1fr); gap: 8px; }
.video-list .video-card { display: grid; grid-template-columns: 150px minmax(0, 1fr); align-items: stretch; }
.video-list .card-body { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr) auto; align-items: center; gap: 20px; padding: 10px 20px; }
.video-list .vb-meta, .video-list .vb-actions { margin: 0; }
.player-screen { display: block; width: 100%; height: 320px; object-fit: contain; border-radius: 10px; background: #151221; }
.player-track { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 14px; }
.pt-label { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.pt-row { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.pt-num { font-size: 11px; color: var(--text-sub); width: 44px; flex-shrink: 0; }
.pt-bar { height: 8px; border-radius: 4px; background: linear-gradient(90deg, #ff9e86, #ff7a9c); }
</style>
