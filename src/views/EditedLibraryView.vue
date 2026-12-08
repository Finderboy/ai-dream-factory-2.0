<template>
  <div class="page">
    <PageHeader title="剪辑视频集" tag="成片输出" tag-color="#ff7a9c"
      desc="分类存储轨道剪辑后的视频。由「AI 视频二次创作」生成的成片自动归入此处。" />

    <div class="hero-card">
      <div class="hero-left">
        <div class="hero-icon"><ScissorOutlined /></div>
        <div>
          <div class="hero-title">轨道剪辑成片库</div>
          <div class="hero-desc">共 {{ editedVideos.length }} 条精剪视频 · 支持按分类存放与二次编辑</div>
        </div>
      </div>
      <a-button type="primary" @click="$router.push('/recreate')"><ScissorOutlined /> 去二次创作</a-button>
    </div>

    <div class="library-card">
      <div class="cat-bar">
        <div class="cat-tabs">
          <button v-for="c in cats" :key="c" class="cat-btn" :class="{ active: activeCat === c }" @click="activeCat = c">{{ c }}</button>
        </div>
        <a-button @click="message.info('演示：新建分类')"><PlusOutlined /> 新建分类</a-button>
      </div>

      <div class="video-grid">
        <div v-for="v in filtered" :key="v.id" class="video-card">
          <VideoCover :cover="v.cover" :emoji="v.emoji" :duration="v.duration" @click="openVideo(v)" />
          <div class="card-body">
            <div class="vb-title">{{ v.title }}</div>
            <div class="vb-meta">
              <a-tag class="vb-cat">{{ v.cat }}</a-tag>
              <span class="vb-date">{{ v.date }}</span>
            </div>
            <div class="vb-tracks"><CodeSandboxOutlined /> {{ v.tracks }} 条轨道</div>
            <div class="vb-actions">
              <a-button type="link" size="small" @click="openVideo(v)">播放</a-button>
              <a-button type="link" size="small" @click="$router.push('/publish')">发布</a-button>
              <a-button type="link" size="small" @click="$router.push('/recreate')">继续剪辑</a-button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <a-modal v-model:open="playVisible" :title="playVideo?.title" width="640px" :footer="null">
      <div class="player-screen" :style="{ background: playVideo?.cover }">
        <span>{{ playVideo?.emoji }}</span>
        <div class="player-play">▶</div>
      </div>
      <div class="player-track">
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
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import { ScissorOutlined, PlusOutlined, CodeSandboxOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoCover from '../components/VideoCover.vue'
import { editedVideos } from '../data/mock'

const cats = ['全部', '美妆产品', '品牌宣传']
const activeCat = ref('全部')
const filtered = computed(() => activeCat.value === '全部' ? editedVideos : editedVideos.filter((v) => v.cat === activeCat.value))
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
.cat-bar { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.cat-tabs { display: flex; gap: 6px; }
.cat-btn { border: 0; background: transparent; color: #5a5f72; font-size: 13px; padding: 6px 12px; border-radius: 8px; cursor: pointer; }
.cat-btn.active { background: #f3efff; color: var(--primary); font-weight: 600; }
.video-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.video-card { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; transition: box-shadow 0.2s, transform 0.2s; }
.video-card:hover { box-shadow: 0 8px 22px rgba(30,20,80,0.1); transform: translateY(-2px); }
.video-card :deep(.video-cover) { border-radius: 0; aspect-ratio: 16 / 10; }
.card-body { padding: 10px 12px 12px; }
.vb-title { font-size: 13px; font-weight: 600; }
.vb-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.vb-cat { margin: 0; font-size: 10px; color: #ff6b8a; background: #fff0f3; border-color: #ffd6e0; }
.vb-date { font-size: 10px; color: var(--text-sub); }
.vb-tracks { font-size: 11px; color: var(--text-sub); margin-top: 8px; }
.vb-actions { display: flex; margin: 6px -8px -6px; }
.vb-actions .ant-btn { font-size: 12px; padding: 0 8px; }
.player-screen { height: 320px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 100px; position: relative; }
.player-play { position: absolute; width: 58px; height: 58px; border-radius: 50%; background: rgba(255,255,255,0.92); color: #ff6b8a; font-size: 20px; display: flex; align-items: center; justify-content: center; padding-left: 3px; }
.player-track { margin-top: 16px; border-top: 1px solid var(--border); padding-top: 14px; }
.pt-label { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.pt-row { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.pt-num { font-size: 11px; color: var(--text-sub); width: 44px; flex-shrink: 0; }
.pt-bar { height: 8px; border-radius: 4px; background: linear-gradient(90deg, #ff9e86, #ff7a9c); }
</style>
