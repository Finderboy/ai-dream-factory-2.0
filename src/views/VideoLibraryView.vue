<template>
  <div class="page">
    <PageHeader title="AI 视频集" tag="成片输出" tag-color="#4fc3a1"
      desc="浏览 AI 视频和漫剧成片，打开漫剧作品查看各集。" />

    <a-tabs :active-key="activeKind" class="video-kind-tabs" :animated="false" @change="switchKind">
      <a-tab-pane v-for="kind in videoKinds" :key="kind.key">
        <template #tab>
          <component :is="kind.icon" aria-hidden="true" />
          {{ kind.label }} <span class="kind-count" aria-hidden="true">{{ kindCounts[kind.key] }}</span>
        </template>
        <div v-if="kind.key === activeKind" class="library-card">
          <div class="cat-bar">
            <div v-if="kind.key === 'video'" class="cat-tabs" role="group" aria-label="作品分类">
              <button v-for="category in visibleCategories" :key="category" type="button" class="cat-btn" :class="{ active: activeCategory === category }" :aria-pressed="activeCategory === category" @click="activeCategory = category">
                {{ category }}<span class="cat-num">{{ category === '全部' ? kindVideos.length : (categoryCounts[category] || 0) }}</span>
              </button>
            </div>
            <h2 v-else class="drama-library-title">漫剧作品</h2>
            <div class="cat-right">
              <a-input-search v-model:value="keywords[kind.key]" class="video-search" :placeholder="kind.searchLabel" :aria-label="kind.searchLabel" allow-clear />
              <a-button v-if="kind.key === 'video'" @click="newCatVisible = true"><PlusOutlined /> 新建分类</a-button>
              <a-dropdown>
                <a-button type="primary">批量发布 <DownOutlined /></a-button>
                <template #overlay>
                  <a-menu>
                    <a-menu-item @click="$router.push('/publish')">发起发布任务</a-menu-item>
                    <a-menu-item @click="message.info('演示：导出视频清单')">导出清单</a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
            </div>
          </div>

          <!-- 视频卡片 -->
          <div class="video-grid">
            <div v-for="v in filteredVideos" :key="v.id" class="video-card">
              <div class="vc-wrap">
                <VideoCover :cover="v.poster ? `url(${v.poster}) center / cover` : v.cover" :emoji="v.poster ? '' : v.emoji"
                  :duration="kind.key === 'video' ? v.duration : ''"
                  :badge="kind.key === 'drama' ? `${episodeCount(v)} 集` : v.sample ? '示例成片' : v.quality" @click="openVideo(v)" />
                <button type="button" class="vc-check" :aria-label="'选择 ' + v.title" :aria-pressed="selected.includes(v.id)" @click.stop="toggleSelect(v.id)">
                  <CheckOutlined v-if="selected.includes(v.id)" aria-hidden="true" />
                </button>
              </div>
              <div class="card-body">
                <div class="vb-title">{{ v.title }}</div>
                <div class="vb-meta">
                  <a-tag v-if="kind.key === 'video'" class="vb-cat">{{ v.cat }}</a-tag>
                  <span v-else class="vb-date">全剧 {{ v.duration }}</span>
                  <span class="vb-date">{{ v.date }}</span>
                </div>
                <div class="vb-actions">
                  <a-button type="link" size="small" @click="openVideo(v)">{{ kind.key === 'drama' ? '查看分集' : '播放' }}</a-button>
                  <a-button type="link" size="small" @click="publish(v)">发布</a-button>
                  <a-dropdown>
                    <a-button type="text" size="small"><EllipsisOutlined /></a-button>
                    <template #overlay>
                      <a-menu>
                        <a-menu-item @click="message.info('演示：重命名')">重命名</a-menu-item>
                        <a-menu-item v-if="kind.key === 'video'" @click="message.info('演示：移动分类')">移动分类</a-menu-item>
                        <a-menu-item @click="$router.push('/recreate')">二次创作</a-menu-item>
                        <a-menu-divider />
                        <a-menu-item @click="removeVideo(v.id)">删除</a-menu-item>
                      </a-menu>
                    </template>
                  </a-dropdown>
                </div>
              </div>
            </div>
          </div>
          <a-empty v-if="!filteredVideos.length" :description="kind.key === 'drama' ? '暂无匹配的漫剧作品' : '暂无符合条件的 AI 视频'" class="empty" />
        </div>
      </a-tab-pane>
    </a-tabs>

    <!-- 播放与分集预览 -->
    <a-modal v-model:open="playVisible" :title="playVideo?.title" width="720px" :footer="null" destroy-on-close @cancel="clearVideoFocus">
      <div class="player">
        <video v-if="playVideo?.sampleSrc" :key="playVideo.id" class="sample-player" :src="playVideo.sampleSrc"
          :poster="playVideo.poster" :aria-label="playVideo.title" controls playsinline preload="metadata" />
        <div v-else class="player-screen" :style="{ background: playVideo?.cover }">
          <span>{{ playVideo?.emoji }}</span>
          <div class="player-play">▶</div>
          <span v-if="playIsDrama" class="player-episode">第 {{ currentEpisode }} 集</span>
        </div>
        <div v-if="playIsDrama" class="player-info" aria-live="polite">
          <strong>第 {{ currentEpisode }} 集<span v-if="playVideo.episodeTitles?.[currentEpisode - 1]"> · {{ playVideo.episodeTitles[currentEpisode - 1] }}</span></strong>
          <div class="pi-sub">{{ playVideo.quality }} · 全剧 {{ playVideo.duration }}</div>
        </div>
        <div v-else-if="playVideo?.sample" class="player-info sample-info">
          <div>
            <div><strong>示例成片</strong> · 创作配置 {{ playVideo.size }} / {{ playVideo.duration }}</div>
            <div class="pi-sub">{{ playVideo.date }} · 视频为原型预览素材</div>
          </div>
          <a-button v-if="playVideo.taskId" type="link" size="small" @click="openSourceTask(playVideo)">查看创作记录</a-button>
        </div>
        <div v-else class="player-info">
          <div><strong>{{ playVideo?.title }}</strong> · {{ playVideo?.quality }} · {{ playVideo?.duration }}</div>
          <div class="pi-sub">{{ playVideo?.cat }} · 生成于 {{ playVideo?.date }}</div>
        </div>
      </div>
      <section v-if="playIsDrama" class="chapters" aria-labelledby="work-episodes-title">
        <h2 id="work-episodes-title" class="chapters-head">分集列表（{{ episodeCount(playVideo) }} 集）</h2>
        <div class="chapter-grid">
          <button v-for="i in episodeCount(playVideo)" :key="i" type="button" class="chapter-item" :aria-pressed="currentEpisode === i" @click="currentEpisode = i">
            <strong class="ch-num">第 {{ i }} 集</strong>
            <span v-if="playVideo.episodeTitles?.[i - 1]" class="ch-label">{{ playVideo.episodeTitles[i - 1] }}</span>
          </button>
        </div>
      </section>
    </a-modal>

    <!-- 新建分类 -->
    <a-modal v-model:open="newCatVisible" title="新建分类" ok-text="创建" cancel-text="取消" @ok="createCat">
      <a-input v-model:value="newCatName" placeholder="输入分类名称" @press-enter="createCat" />
    </a-modal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  CheckOutlined,
  DownOutlined,
  EllipsisOutlined,
  PlaySquareOutlined,
  PlusOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoCover from '../components/VideoCover.vue'
import { videos as seedVideos } from '../data/mock'
import { generatedVideos, removeGeneratedVideo } from '../data/creationWorkspace'

const router = useRouter()
const route = useRoute()
const sampleCatalog = ref([...seedVideos])
const videos = computed(() => [...generatedVideos.value, ...sampleCatalog.value])
const videoKinds = [
  { key: 'video', label: 'AI 视频', searchLabel: '搜索 AI 视频', icon: VideoCameraOutlined },
  { key: 'drama', label: 'AI 漫剧', searchLabel: '搜索漫剧作品', icon: PlaySquareOutlined }
]

function videoKind(video) {
  if (video.kind === 'video' || video.kind === 'drama') return video.kind
  return episodeCount(video) > 1 ? 'drama' : 'video'
}

function episodeCount(video) {
  return video.episodeTitles?.length || video.chapters || 1
}

const videoCategories = ref([...new Set(seedVideos.filter((video) => videoKind(video) === 'video').map(({ cat }) => cat))])
const activeCategory = ref('全部')
const keywords = reactive({ video: '', drama: '' })
const focusedVideo = computed(() => typeof route.query.focus === 'string'
  ? videos.value.find(({ id }) => String(id) === route.query.focus)
  : undefined
)
const activeKind = computed(() => focusedVideo.value
  ? videoKind(focusedVideo.value)
  : route.query.tab === 'drama' ? 'drama' : 'video'
)
const visibleCategories = computed(() => ['全部', ...new Set([
  ...videoCategories.value,
  ...generatedVideos.value.map(({ cat }) => cat)
])])
const kindVideos = computed(() => videos.value.filter((video) => videoKind(video) === activeKind.value))
const kindCounts = computed(() => Object.fromEntries(videoKinds.map(({ key }) => [
  key, videos.value.filter((video) => videoKind(video) === key).length
])))
const categoryCounts = computed(() => {
  const counts = Object.create(null)
  for (const { cat } of kindVideos.value) counts[cat] = (counts[cat] || 0) + 1
  return counts
})
const selected = ref([])
const filteredVideos = computed(() => {
  const search = keywords[activeKind.value].trim().toLowerCase()
  return kindVideos.value.filter((video) =>
    (activeKind.value === 'drama' || activeCategory.value === '全部' || video.cat === activeCategory.value)
    && video.title.toLowerCase().includes(search)
  )
})

function switchKind(kind) {
  router.replace({ query: { ...route.query, tab: kind === 'drama' ? kind : undefined, focus: undefined } })
}

watch(activeKind, () => { selected.value = [] })

const toggleSelect = (id) => {
  const i = selected.value.indexOf(id)
  if (i >= 0) selected.value.splice(i, 1)
  else selected.value.push(id)
}

const playVisible = ref(false)
const playVideoId = ref(null)
const playVideo = computed(() => videos.value.find(({ id }) => id === playVideoId.value))
const currentEpisode = ref(1)
const playIsDrama = computed(() => playVideo.value && videoKind(playVideo.value) === 'drama')
const openVideo = (v) => { playVideoId.value = v.id; currentEpisode.value = 1; playVisible.value = true }
const clearVideoFocus = () => {
  if (typeof route.query.focus === 'string') switchKind(activeKind.value)
}
watch([() => route.query.focus, () => focusedVideo.value?.id], () => {
  if (focusedVideo.value) openVideo(focusedVideo.value)
  else playVisible.value = false
}, { immediate: true })
const openSourceTask = (v) => router.push({ name: 'records', query: { batch: v.batchId || undefined, focus: v.taskId } })
const publish = (v) => { sessionStorage.setItem('dreamfactory_publish_video', v.title); router.push('/publish') }
const removeVideo = (id) => {
  if (!removeGeneratedVideo(id)) sampleCatalog.value = sampleCatalog.value.filter((v) => v.id !== id)
  selected.value = selected.value.filter((value) => value !== id)
  if (!visibleCategories.value.includes(activeCategory.value)) activeCategory.value = '全部'
  message.success('已删除')
}

const newCatVisible = ref(false)
const newCatName = ref('')
const createCat = () => {
  const name = newCatName.value.trim()
  if (!name) return message.warning('请输入分类名称')
  if (visibleCategories.value.includes(name)) return message.warning('已有同名分类')
  videoCategories.value.push(name)
  newCatVisible.value = false
  newCatName.value = ''
  message.success('分类已创建')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.video-kind-tabs :deep(.ant-tabs-tab .anticon) { margin-inline-end: 7px; }
.video-kind-tabs :deep(.ant-tabs-tab-active .ant-tabs-tab-btn) { color: var(--primary-deep); font-weight: 650; }
.video-kind-tabs :deep(.ant-tabs-ink-bar) { background: var(--primary); }
.kind-count { margin-inline-start: 5px; padding: 1px 6px; border-radius: 9px; background: #f1ecf9; color: #685887; font-size: 11px; }
.library-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px 24px; }
.cat-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-bottom: 16px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.drama-library-title { margin: 0; font-size: 15px; font-weight: 650; }
.cat-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.cat-btn { max-width: 100%; overflow-wrap: anywhere; border: 1px solid transparent; background: transparent; color: #5a5f72; font-size: 13px; padding: 6px 12px; border-radius: 8px; cursor: pointer; }
.cat-btn:hover { background: #faf8ff; }
.cat-btn.active { background: #f3efff; color: var(--primary); font-weight: 600; }
.cat-num { font-size: 10px; color: var(--text-sub); margin-left: 5px; background: #fff; border-radius: 8px; padding: 1px 5px; }
.cat-right { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; min-width: 0; }
.video-search { width: min(100%, 200px); }
.video-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.video-card { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; transition: box-shadow 0.2s, transform 0.2s; }
.video-card:hover { box-shadow: 0 8px 22px rgba(30, 20, 80, 0.1); transform: translateY(-2px); }
.vc-wrap { position: relative; }
.vc-wrap :deep(.video-cover) { border-radius: 0; aspect-ratio: 16 / 10; }
.vc-check { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 5px; border: 2px solid rgba(255,255,255,0.9); background: rgba(0,0,0,0.2); cursor: pointer; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.vc-check[aria-pressed="true"] { background: var(--primary); }
.card-body { padding: 10px 12px 12px; }
.vb-title { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vb-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.vb-cat { margin: 0; font-size: 10px; color: var(--primary-deep); background: #f3efff; border-color: #e6ddff; }
.vb-date { font-size: 10px; color: var(--text-sub); }
.vb-actions { display: flex; align-items: center; gap: 0; margin: 6px -8px -6px; }
.vb-actions .ant-btn { font-size: 12px; padding: 0 8px; }
.empty { padding: 60px 0; }

.player-screen { position: relative; height: 340px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 110px; }
.sample-player { display: block; width: 100%; height: 340px; border-radius: 10px; background: #151221; object-fit: contain; }
.player-play { position: absolute; width: 62px; height: 62px; border-radius: 50%; background: rgba(255,255,255,0.92); color: var(--primary); font-size: 22px; display: flex; align-items: center; justify-content: center; padding-left: 4px; }
.player-episode { position: absolute; top: 12px; left: 12px; padding: 4px 9px; border-radius: 6px; background: #242036bf; color: #fff; font-size: 12px; }
.player-info { margin-top: 14px; font-size: 14px; }
.sample-info { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.pi-sub { font-size: 12px; color: var(--text-sub); margin-top: 4px; }
.chapters { margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px; }
.chapters-head { font-size: 14px; font-weight: 600; margin: 0 0 12px; }
.chapter-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.chapter-item { display: grid; gap: 3px; min-width: 0; text-align: left; border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; background: #fff; cursor: pointer; }
.chapter-item:hover, .chapter-item[aria-pressed='true'] { border-color: var(--primary); background: #f7f4ff; }
.chapter-item:focus-visible { outline: 2px solid var(--primary-deep); outline-offset: 2px; }
.ch-num { font-size: 12px; color: var(--primary-deep); }
.ch-label { overflow: hidden; color: #66617a; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }

@media (max-width: 1120px) {
  .video-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 880px) {
  .video-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 520px) {
  .library-card { padding: 12px; }
  .video-grid { grid-template-columns: minmax(0, 1fr); }
  .player-screen { height: min(52vw, 340px); font-size: 70px; }
  .chapter-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>
