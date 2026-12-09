<template>
  <main class="asset-page asset-overview">
    <PageBreadcrumb />
    <section class="overview-hero" aria-labelledby="asset-title">
      <div class="hero-copy">
        <h1 id="asset-title">我的 AI 资产</h1>
        <p>集中管理企业知识、AI 角色和创作素材，<br class="hero-break">在视频创作时直接选用。</p>
        <router-link class="hero-link" :to="{ name: 'scene' }">
          <VideoCameraOutlined /> 前往视频场景 <ArrowRightOutlined />
        </router-link>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="hero-orbit orbit-inner"></div>
        <div class="hero-orbit orbit-outer"></div>
        <span class="hero-spark spark-one">✦</span>
        <span class="hero-spark spark-two">✧</span>
        <span class="hero-spark spark-three">✦</span>
        <div class="hero-tile tile-knowledge"><FileTextOutlined /></div>
        <div class="hero-tile tile-material"><PictureOutlined /></div>
        <div class="hero-tile tile-role"><UserOutlined /></div>
      </div>
    </section>

    <section class="overview-section" aria-labelledby="asset-modules">
      <h2 id="asset-modules">资产管理</h2>
      <div class="module-grid">
        <router-link
          v-for="module in modules"
          :key="module.name"
          :to="{ name: module.name }"
          class="asset-panel module-card"
        >
          <div class="module-head">
            <span class="module-icon" :class="module.name"><component :is="module.icon" /></span>
            <ArrowUpOutlined class="module-arrow" />
          </div>
          <h3>{{ module.title }}</h3>
          <p>{{ module.description }}</p>
          <div class="module-count">
            <strong>{{ module.count }}</strong> {{ module.unit }}
            <span v-if="module.detail">{{ module.detail }}</span>
          </div>
        </router-link>
      </div>
    </section>

    <section class="overview-section" aria-labelledby="asset-recent">
      <h2 id="asset-recent">最近更新</h2>
      <div class="asset-panel recent-list">
        <router-link
          v-for="entry in recentAssets"
          :key="`${entry.route}-${entry.id}`"
          :to="{ name: entry.route, query: entry.query }"
          class="recent-row"
        >
          <span class="recent-icon" :class="entry.route"><component :is="entry.icon" /></span>
          <span class="recent-name">{{ entry.name }}</span>
          <span class="recent-kind">{{ entry.kind }}</span>
          <time :datetime="entry.updatedAt">{{ entry.updatedAt }}</time>
          <RightOutlined class="recent-arrow" />
        </router-link>
        <a-empty v-if="!recentAssets.length" class="asset-empty" description="暂无更新记录" />
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed } from 'vue'
import PageBreadcrumb from '../components/PageBreadcrumb.vue'
import {
  ArrowRightOutlined,
  ArrowUpOutlined,
  FileTextOutlined,
  PictureOutlined,
  RightOutlined,
  UserOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue'
import { assetKnowledgeGroups, assetMaterials, customAssetRoles, favoriteAssetRoleIds } from '../data/assetStore'

const imageCount = computed(() => assetMaterials.value.filter(({ type }) => type === 'image').length)
const videoCount = computed(() => assetMaterials.value.filter(({ type }) => type === 'video').length)

const modules = computed(() => [
  {
    name: 'knowledge', icon: FileTextOutlined, title: '企业知识库',
    description: '沉淀企业介绍、产品卖点和联系信息。',
    count: assetKnowledgeGroups.value.length, unit: '个知识库'
  },
  {
    name: 'role', icon: UserOutlined, title: 'AI 角色',
    description: '定制出镜人物，浏览和收藏公共角色。',
    count: customAssetRoles.value.length, unit: '个自定义角色', detail: `${favoriteAssetRoleIds.value.length} 个收藏`
  },
  {
    name: 'material', icon: PictureOutlined, title: '我的素材库',
    description: '按类别管理图片、视频、道具和场景。',
    count: assetMaterials.value.length, unit: '项素材', detail: `${imageCount.value} 张图片 · ${videoCount.value} 段视频`
  }
])

const recentAssets = computed(() => [
  ...assetKnowledgeGroups.value.map((item) => ({
    ...item, route: 'knowledge', query: { focus: item.id }, kind: '企业知识库', icon: FileTextOutlined
  })),
  ...customAssetRoles.value.map((item) => ({
    ...item, route: 'role', query: { focus: item.id }, kind: 'AI 角色', icon: UserOutlined
  })),
  ...assetMaterials.value.map((item) => ({
    ...item, route: 'material', query: { focus: item.id }, kind: item.type === 'video' ? '视频素材' : '图片素材',
    icon: item.type === 'video' ? VideoCameraOutlined : PictureOutlined
  }))
].sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)).slice(0, 5))
</script>

<style scoped>
.overview-hero {
  min-height: 242px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  isolation: isolate;
  overflow: hidden;
  position: relative;
  border-radius: 18px;
  border: 1px solid #ebe4fe;
  background: radial-gradient(ellipse at 82% 64%, #deccff 0, #eee5ff 27%, transparent 55%),
    linear-gradient(112deg, #faf7ff 0%, #f2edff 64%, #eee6ff 100%);
}
.hero-copy { z-index: 1; padding: 34px 40px 36px; }
.hero-copy h1 {
  margin: 0;
  color: #26203c;
  font-size: clamp(30px, 3.1vw, 45px);
  font-weight: 800;
  letter-spacing: -.055em;
  line-height: 1.2;
}
.hero-copy p { margin: 12px 0 21px; color: #5d5575; font-size: 14px; line-height: 1.75; }
.hero-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 9px 13px;
  border: 1px solid #e0d1fe;
  border-radius: 8px;
  background: #ffffffb0;
  color: #643dbd;
  font-size: 13px;
  font-weight: 650;
  transition: background .18s, border-color .18s;
}
.hero-link:hover { color: #503095; background: #fff; border-color: #bfa4f7; }
.hero-link .anticon:last-child { font-size: 11px; margin-left: 4px; }
.hero-art { position: absolute; top: 50%; right: clamp(12px, 7vw, 108px); width: 340px; height: 240px; transform: translateY(-50%); pointer-events: none; }
.hero-tile {
  position: absolute;
  display: grid;
  place-items: center;
  border-radius: 20px;
  width: 94px;
  height: 94px;
  border: 1px solid #ffffffa8;
  box-shadow: inset 0 1px 2px #fff9, 0 12px 28px #5f419d37;
  color: #7244c6;
  font-size: 37px;
}
.tile-knowledge { left: 57px; top: 62px; transform: rotate(-18deg); background: linear-gradient(145deg, #fff, #ebdbff); }
.tile-material { top: 71px; right: 40px; transform: rotate(18deg); background: linear-gradient(145deg, #fefcff, #dac6ff); }
.tile-role { left: 122px; top: 88px; width: 103px; height: 103px; background: linear-gradient(145deg, #a279ff, #7141db); color: #fff; transform: rotate(-5deg); }
.hero-orbit { position: absolute; border: 1px solid #a07ae946; border-radius: 50%; transform: rotate(-20deg); }
.orbit-inner { inset: 42px 33px 52px 26px; }
.orbit-outer { inset: 22px 3px 34px 0; }
.hero-spark { position: absolute; color: #8d61df; line-height: 1; }
.spark-one { top: 36px; right: 104px; font-size: 19px; }
.spark-two { left: 20px; bottom: 57px; font-size: 26px; }
.spark-three { right: 35px; bottom: 38px; font-size: 12px; }
.overview-section { margin-top: 25px; }
.overview-section h2 { margin: 0 0 13px; color: #25223a; font-size: 18px; font-weight: 730; }
.module-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.module-card {
  display: block;
  padding: 18px 19px 15px;
  color: inherit;
  transition: transform .18s, box-shadow .18s, border-color .18s;
}
.module-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px #46377111; border-color: #dcccff; color: inherit; }
.module-head { display: flex; align-items: center; justify-content: space-between; }
.module-icon, .recent-icon { display: grid; place-items: center; border-radius: 10px; width: 40px; height: 40px; font-size: 19px; }
.knowledge { background: #f0e9ff; color: #7848d6; }
.role { background: #e9edff; color: #5267c6; }
.material { background: #e5f5ef; color: #28846c; }
.module-arrow { transform: rotate(45deg); font-size: 13px; color: #827b94; }
.module-card h3 { margin: 13px 0 3px; color: #2b263d; font-size: 16px; font-weight: 730; }
.module-card p { margin: 0; color: #68657b; line-height: 1.6; font-size: 13px; }
.module-count { margin-top: 14px; border-top: 1px solid #eeedf4; padding-top: 12px; color: #5f5a71; font-size: 12px; }
.module-count strong { color: #2c253e; font-size: 18px; line-height: 1; margin-right: 2px; font-variant-numeric: tabular-nums; }
.module-count span { margin-left: 8px; padding-left: 8px; color: #716a84; border-left: 1px solid #e6e1ee; white-space: nowrap; }
.recent-list { overflow: hidden; }
.recent-row { display: grid; grid-template-columns: 32px minmax(0, 1fr) 100px 94px 14px; gap: 13px; align-items: center; padding: 10px 18px; color: inherit; }
.recent-row:not(:last-child) { border-bottom: 1px solid #f0eef5; }
.recent-row:hover { background: #faf7ff; color: #5b3db8; }
.recent-icon { width: 30px; height: 30px; font-size: 15px; border-radius: 8px; }
.recent-name { font-size: 13px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.recent-kind, .recent-row time, .recent-arrow { color: #716c82; font-size: 12px; }
.recent-row time { font-variant-numeric: tabular-nums; }

@media (max-width: 1100px) {
  .module-count span { margin-left: 0; padding-left: 0; border-left: 0; display: block; margin-top: 5px; }
}
@media (max-width: 920px) {
  .hero-art { transform: translateY(-50%) scale(.8); transform-origin: right center; }
  .hero-copy { padding-inline: 26px; }
  .module-grid { gap: 11px; }
  .module-card { padding: 14px; }
}
@media (max-width: 680px) {
  .hero-art { right: -95px; opacity: .48; transform: translateY(-50%) scale(.65); }
  .module-grid { grid-template-columns: 1fr; }
  .recent-row { grid-template-columns: 32px minmax(0, 1fr) 72px 13px; padding-inline: 12px; gap: 8px; }
  .recent-kind { display: none; }
  .recent-row time { font-size: 11px; }
}
</style>
