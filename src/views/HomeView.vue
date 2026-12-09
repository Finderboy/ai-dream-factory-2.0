<template>
  <main class="home-workspace">
    <PageBreadcrumb />
    <h1 class="home-title">首页</h1>
    <nav class="home-launch-grid" aria-label="创作快捷入口">
      <RouterLink v-for="item in launchItems" :key="item.key" :to="item.to" class="home-launch" :class="item.key">
        <img class="launch-art" :src="item.image" alt="" decoding="async">
        <span class="launch-wash" aria-hidden="true"></span>
        <div class="launch-copy">
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
          <span class="launch-arrow" aria-hidden="true"><ArrowRightOutlined /></span>
        </div>
      </RouterLink>
    </nav>

    <HomeWorkspaceOverview />
    <HomeAssetShelves class="home-browse" />
  </main>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { ArrowRightOutlined } from '@ant-design/icons-vue'
import PageBreadcrumb from '../components/PageBreadcrumb.vue'
import HomeWorkspaceOverview from '../components/HomeWorkspaceOverview.vue'
import HomeAssetShelves from '../components/HomeAssetShelves.vue'

const launchItems = [
  {
    key: 'launch-role',
    title: 'AI 人物角色定制',
    description: '上传人物照片，创建专属出镜角色。',
    to: { name: 'role', query: { action: 'customize' } },
    image: '/assets/home/launch-role.webp'
  },
  {
    key: 'launch-batch',
    title: '批量 AI 视频创作',
    description: '配置创作计划，批量生成视频作品。',
    to: { name: 'batch' },
    image: '/assets/home/launch-batch.webp'
  },
  {
    key: 'launch-drama',
    title: 'AI 漫剧',
    description: '从剧本出发，组织角色、场景与分镜。',
    to: { name: 'drama-create' },
    image: '/assets/home/launch-drama.webp'
  },
  {
    key: 'launch-matrix',
    title: 'AI 矩阵营销',
    description: '选择成片和账号，创建矩阵发布任务。',
    to: { name: 'publish' },
    image: '/assets/home/launch-matrix.webp'
  }
]
</script>

<style scoped>
.home-workspace {
  max-width: 1600px;
  margin: 0 auto;
  padding: 17px 18px 25px;
  border: 1px solid #ececf4;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 3px 12px #25214705;
}

.home-title {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.home-launch-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 21px;
}

.home-browse { margin-top: 16px; }

.home-launch {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: clamp(162px, 14vw, 225px);
  overflow: hidden;
  align-items: center;
  isolation: isolate;
  border-radius: 13px;
  background: var(--launch-color);
  color: #fff;
  transition: box-shadow 180ms ease, transform 180ms ease;
}

.home-launch:hover {
  transform: translateY(-2px);
  color: #fff;
  box-shadow: 0 8px 18px var(--launch-shadow);
}

.home-launch:focus-visible {
  outline: 3px solid var(--primary);
  outline-offset: 3px;
}

.launch-role {
  --launch-color: #b35318;
  --launch-mid: #bb631e;
  --launch-shadow: #b85a2b42;
  --launch-glow: #ffd987;
}

.launch-batch {
  --launch-color: #633dc7;
  --launch-mid: #6b46cb;
  --launch-shadow: #6943cc41;
  --launch-glow: #d2bfff;
}

.launch-drama {
  --launch-color: #1749b7;
  --launch-mid: #2358ce;
  --launch-shadow: #2359cb41;
  --launch-glow: #a8ccff;
}

.launch-matrix {
  --launch-color: #231936;
  --launch-mid: #211538;
  --launch-shadow: #36205c4c;
  --launch-glow: #c986dc;
}

.launch-art {
  position: absolute;
  z-index: -2;
  inset: 0 0 0 auto;
  width: 70%;
  height: 100%;
  object-fit: cover;
  object-position: 65% 52%;
  transition: transform 230ms ease;
}

.launch-matrix .launch-art { width: 78%; }
.home-launch:hover .launch-art { transform: scale(1.04); }

.launch-wash {
  position: absolute;
  z-index: -1;
  inset: 0;
  background:
    radial-gradient(ellipse at 8% 0%, color-mix(in srgb, var(--launch-glow) 22%, transparent), transparent 61%),
    linear-gradient(90deg, var(--launch-color) 0%, var(--launch-mid) 33%, color-mix(in srgb, var(--launch-mid) 65%, transparent) 51%, transparent 76%);
}

.launch-copy {
  width: 100%;
  padding: 18px clamp(12px, 1.48vw, 24px);
}

.launch-copy h2 {
  max-width: 94%;
  margin: 0;
  color: #fff;
  font-size: clamp(16px, 1.5vw, 24px);
  font-weight: 740;
  line-height: 1.24;
  letter-spacing: -.025em;
  text-shadow: 0 1px 5px #1c123439;
}

.launch-copy p {
  max-width: min(61%, 178px);
  margin: 7px 0 14px;
  color: #fff;
  font-size: 12px;
  line-height: 1.55;
  text-shadow: 0 1px 4px #13082f40;
}

.launch-arrow {
  display: grid;
  width: 33px;
  height: 33px;
  place-items: center;
  border: 1px solid #ffffff45;
  border-radius: 8px;
  background: #ffffff30;
  font-size: 15px;
  transition: background 180ms ease, transform 180ms ease;
}

.home-launch:hover .launch-arrow {
  transform: translateX(2px);
  background: #ffffff50;
}

@media (max-width: 1120px) {
  .home-launch-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .home-launch { min-height: 176px; }
  .launch-art { width: 64%; }
  .launch-copy h2 { font-size: 20px; }
}

@media (max-width: 720px) {
  .home-workspace { padding: 11px 12px 20px; border-radius: 12px; }
  .home-launch-grid { margin-bottom: 17px; gap: 9px; }
  .home-launch { min-height: 136px; border-radius: 10px; }
  .launch-art,
  .launch-matrix .launch-art { width: 84%; }
  .launch-copy { padding: 12px 10px; }
  .launch-copy h2 { font-size: 16px; }
  .launch-copy p { max-width: 72%; margin: 5px 0 8px; font-size: 11px; }
  .launch-arrow { width: 29px; height: 29px; font-size: 13px; }
}

@media (max-width: 360px) {
  .home-launch { min-height: 122px; }
  .launch-copy h2 { font-size: 14px; }
  .launch-copy p { max-width: 82%; }
}

@media (prefers-reduced-motion: reduce) {
  .home-launch, .launch-art, .launch-arrow { transition: none; }
}
</style>
