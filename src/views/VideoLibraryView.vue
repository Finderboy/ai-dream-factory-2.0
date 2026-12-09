<template>
  <div class="page">
    <PageHeader title="AI 视频集" tag="成片输出" tag-color="#4fc3a1"
      desc="分类存储 AI 生成与漫剧成片（1080P）；漫剧为长片，打开可查看分片。" />

    <div class="library-card">
      <!-- 分类栏 -->
      <div class="cat-bar">
        <div class="cat-tabs">
          <button v-for="c in categories" :key="c" class="cat-btn" :class="{ active: activeCat === c }" @click="activeCat = c">
            {{ c }}<span class="cat-num">{{ c === '全部' ? videos.length : videos.filter(v => v.cat === c).length }}</span>
          </button>
        </div>
        <div class="cat-right">
          <a-input-search v-model:value="keyword" placeholder="搜索视频" style="width: 200px" allow-clear />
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
            <div class="vc-check" @click.stop="toggleSelect(v.id)">
              <CheckOutlined v-if="selected.includes(v.id)" />
            </div>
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
      <a-empty v-if="!filteredVideos.length" description="该分类暂无视频" class="empty" />
    </div>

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
      <a-input v-model:value="newCatName" placeholder="输入分类名称" />
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { PlusOutlined, DownOutlined, CheckOutlined, EllipsisOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoCover from '../components/VideoCover.vue'
import { videos as seedVideos, videoCategories } from '../data/mock'

const router = useRouter()
const route = useRoute()
const videos = ref([...seedVideos])
const categories = ref([...videoCategories])
const activeCat = ref('全部')
const keyword = ref('')
const selected = ref([])
const filteredVideos = computed(() => videos.value.filter((v) =>
  (activeCat.value === '全部' || v.cat === activeCat.value) && v.title.includes(keyword.value)
))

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
  if (typeof route.query.focus === 'string') {
    router.replace({ query: { ...route.query, focus: undefined } })
  }
}
watch(() => route.query.focus, (focus) => {
  const video = typeof focus === 'string' && videos.value.find(({ id }) => String(id) === focus)
  if (video) openVideo(video)
  else playVisible.value = false
}, { immediate: true })
const publish = (v) => { sessionStorage.setItem('dreamfactory_publish_video', v.title); router.push('/publish') }
const removeVideo = (id) => { videos.value = videos.value.filter((v) => v.id !== id); message.success('已删除') }

const newCatVisible = ref(false)
const newCatName = ref('')
const createCat = () => {
  if (!newCatName.value) return message.warning('请输入分类名称')
  if (!categories.value.includes(newCatName.value)) categories.value.push(newCatName.value)
  newCatVisible.value = false
  newCatName.value = ''
  message.success('分类已创建')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.library-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px 24px; }
.cat-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-bottom: 16px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
.cat-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
.cat-btn { border: 1px solid transparent; background: transparent; color: #5a5f72; font-size: 13px; padding: 6px 12px; border-radius: 8px; cursor: pointer; }
.cat-btn:hover { background: #faf8ff; }
.cat-btn.active { background: #f3efff; color: var(--primary); font-weight: 600; }
.cat-num { font-size: 10px; color: var(--text-sub); margin-left: 5px; background: #fff; border-radius: 8px; padding: 1px 5px; }
.cat-right { display: flex; align-items: center; gap: 10px; }
.video-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.video-card { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; transition: box-shadow 0.2s, transform 0.2s; }
.video-card:hover { box-shadow: 0 8px 22px rgba(30, 20, 80, 0.1); transform: translateY(-2px); }
.vc-wrap { position: relative; }
.vc-wrap :deep(.video-cover) { border-radius: 0; aspect-ratio: 16 / 10; }
.vc-check { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; border-radius: 5px; border: 2px solid rgba(255,255,255,0.9); background: rgba(0,0,0,0.2); cursor: pointer; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.vc-check:has(.anticon) { background: var(--primary); }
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
</style>
