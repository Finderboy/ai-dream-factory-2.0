<template>
  <div class="page">
    <PageHeader title="AI 视频集" tag="成片输出" tag-color="#4fc3a1"
      desc="分开浏览 AI 视频和 AI 漫剧，按分类查找作品并查看分集。" />

    <a-tabs :active-key="activeKind" class="video-kind-tabs" :animated="false" @change="switchKind">
      <a-tab-pane v-for="kind in videoKinds" :key="kind.key">
        <template #tab>
          <component :is="kind.icon" aria-hidden="true" />
          {{ kind.label }} <span class="kind-count" aria-hidden="true">{{ kindCounts[kind.key] }}</span>
        </template>
        <div v-if="kind.key === activeKind" class="library-card">
          <!-- 分类栏 -->
          <div class="cat-bar">
            <div class="cat-tabs" role="group" aria-label="作品分类">
              <button v-for="category in visibleCategories" :key="category" type="button" class="cat-btn" :class="{ active: activeFilters.category === category }" :aria-pressed="activeFilters.category === category" @click="activeFilters.category = category">
                {{ category }}<span class="cat-num">{{ category === '全部' ? kindVideos.length : (categoryCounts[category] || 0) }}</span>
              </button>
            </div>
            <div class="cat-right">
              <a-input-search v-model:value="activeFilters.keyword" class="video-search" :placeholder="'搜索' + kind.label" :aria-label="'搜索' + kind.label" allow-clear />
              <a-button @click="newCatVisible = true"><PlusOutlined /> 新建分类</a-button>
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
                <VideoCover :cover="v.cover" :emoji="v.emoji" :duration="v.duration"
                  :badge="v.chapters > 1 ? `${v.chapters} 集` : v.quality" @click="openVideo(v)" />
                <button type="button" class="vc-check" :aria-label="'选择 ' + v.title" :aria-pressed="selected.includes(v.id)" @click.stop="toggleSelect(v.id)">
                  <CheckOutlined v-if="selected.includes(v.id)" aria-hidden="true" />
                </button>
              </div>
              <div class="card-body">
                <div class="vb-title">{{ v.title }}</div>
                <div class="vb-meta">
                  <a-tag class="vb-cat">{{ v.cat }}</a-tag>
                  <span class="vb-date">{{ v.date }}</span>
                </div>
                <div class="vb-actions">
                  <a-button type="link" size="small" @click="openVideo(v)">{{ v.chapters > 1 ? '查看分片' : '播放' }}</a-button>
                  <a-button type="link" size="small" @click="publish(v)">发布</a-button>
                  <a-dropdown>
                    <a-button type="text" size="small"><EllipsisOutlined /></a-button>
                    <template #overlay>
                      <a-menu>
                        <a-menu-item @click="message.info('演示：重命名')">重命名</a-menu-item>
                        <a-menu-item @click="message.info('演示：移动分类')">移动分类</a-menu-item>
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
          <a-empty v-if="!filteredVideos.length" :description="'暂无符合条件的' + kind.label" class="empty" />
        </div>
      </a-tab-pane>
    </a-tabs>

    <!-- 播放 / 分片弹窗 -->
    <a-modal v-model:open="playVisible" :title="playVideo?.title" width="720px" :footer="null" @cancel="clearVideoFocus">
      <div class="player">
        <div class="player-screen" :style="{ background: playVideo?.cover }">
          <span>{{ playVideo?.emoji }}</span>
          <div class="player-play">▶</div>
        </div>
        <div class="player-info">
          <div><strong>{{ playVideo?.title }}</strong> · {{ playVideo?.quality }} · {{ playVideo?.duration }}</div>
          <div class="pi-sub">{{ playVideo?.cat }} · 生成于 {{ playVideo?.date }}</div>
        </div>
      </div>
      <div v-if="playVideo?.chapters > 1" class="chapters">
        <div class="chapters-head">分集列表（{{ playVideo.chapters }} 集）</div>
        <div class="chapter-grid">
          <div v-for="i in playVideo.chapters" :key="i" class="chapter-item" :class="{ active: currentChapter === i }" @click="currentChapter = i">
            <div class="ch-num">{{ String(i).padStart(2, '0') }}</div>
            <div class="ch-label">第 {{ i }} 集</div>
          </div>
        </div>
      </div>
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

const router = useRouter()
const route = useRoute()
const videos = ref([...seedVideos])
const videoKinds = [
  { key: 'video', label: 'AI 视频', icon: VideoCameraOutlined },
  { key: 'drama', label: 'AI 漫剧', icon: PlaySquareOutlined }
]

function videoKind(video) {
  if (video.kind === 'video' || video.kind === 'drama') return video.kind
  return video.chapters > 1 ? 'drama' : 'video'
}

const categoriesByKind = reactive(Object.fromEntries(videoKinds.map(({ key }) => [
  key, [...new Set(seedVideos.filter((video) => videoKind(video) === key).map(({ cat }) => cat))]
])))
const filters = reactive({
  video: { category: '全部', keyword: '' },
  drama: { category: '全部', keyword: '' }
})
const focusedVideo = computed(() => typeof route.query.focus === 'string'
  ? videos.value.find(({ id }) => String(id) === route.query.focus)
  : undefined
)
const activeKind = computed(() => focusedVideo.value
  ? videoKind(focusedVideo.value)
  : route.query.tab === 'drama' ? 'drama' : 'video'
)
const activeFilters = computed(() => filters[activeKind.value])
const visibleCategories = computed(() => ['全部', ...categoriesByKind[activeKind.value]])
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
  const { category, keyword } = activeFilters.value
  const search = keyword.trim().toLowerCase()
  return kindVideos.value.filter((video) =>
    (category === '全部' || video.cat === category) && video.title.toLowerCase().includes(search)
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
const playVideo = ref(null)
const currentChapter = ref(1)
const openVideo = (v) => { playVideo.value = v; currentChapter.value = 1; playVisible.value = true }
const clearVideoFocus = () => {
  if (typeof route.query.focus === 'string') switchKind(activeKind.value)
}
watch(focusedVideo, (video) => {
  if (video) openVideo(video)
  else playVisible.value = false
}, { immediate: true })
const publish = (v) => { sessionStorage.setItem('dreamfactory_publish_video', v.title); router.push('/publish') }
const removeVideo = (id) => { videos.value = videos.value.filter((v) => v.id !== id); message.success('已删除') }

const newCatVisible = ref(false)
const newCatName = ref('')
const createCat = () => {
  const name = newCatName.value.trim()
  const categories = categoriesByKind[activeKind.value]
  if (!name) return message.warning('请输入分类名称')
  if (name === '全部' || categories.includes(name)) return message.warning('该标签下已有同名分类')
  categories.push(name)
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
.player-play { position: absolute; width: 62px; height: 62px; border-radius: 50%; background: rgba(255,255,255,0.92); color: var(--primary); font-size: 22px; display: flex; align-items: center; justify-content: center; padding-left: 4px; }
.player-info { margin-top: 14px; font-size: 14px; }
.pi-sub { font-size: 12px; color: var(--text-sub); margin-top: 4px; }
.chapters { margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px; }
.chapters-head { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
.chapter-grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 8px; }
.chapter-item { text-align: center; border: 1px solid var(--border); border-radius: 8px; padding: 8px 2px; cursor: pointer; }
.chapter-item.active { border-color: var(--primary); background: #f7f4ff; }
.ch-num { font-size: 15px; font-weight: 700; color: var(--primary-deep); }
.ch-label { font-size: 10px; color: var(--text-sub); margin-top: 2px; }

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
