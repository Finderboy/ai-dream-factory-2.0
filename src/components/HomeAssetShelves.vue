<template>
  <div class="home-asset-shelves">
    <section v-for="shelf in shelves" :key="shelf.id" class="home-shelf" :aria-label="shelf.label">
      <header class="shelf-heading">
        <div v-if="shelf.id === 'work'" class="shelf-tabs" role="tablist" aria-label="任务与作品">
          <button
            v-for="(tab, index) in workTabs"
            :id="'home-shelf-tab-' + tab.id"
            :key="tab.id"
            :ref="(button) => { tabButtons[index] = button }"
            type="button"
            role="tab"
            :aria-selected="mode === tab.id"
            :tabindex="mode === tab.id ? 0 : -1"
            aria-controls="home-work-shelf-panel"
            @click="mode = tab.id"
            @keydown="navigateTabs($event, index)"
          >
            {{ tab.label }} <span>{{ tab.count }}</span>
          </button>
        </div>
        <h2 v-else class="shelf-title">{{ shelf.label }}</h2>
        <router-link class="shelf-all-link" :to="{ name: shelf.route }">
          {{ shelf.allLabel }} <RightOutlined aria-hidden="true" />
        </router-link>
      </header>

      <div
        :id="shelf.id === 'work' ? 'home-work-shelf-panel' : undefined"
        :role="shelf.id === 'work' ? 'tabpanel' : undefined"
        :aria-labelledby="shelf.id === 'work' ? 'home-shelf-tab-' + mode : undefined"
      >
        <div v-if="shelf.filters.length" class="shelf-filters" role="group" :aria-label="shelf.filterLabel">
          <button
            v-for="filter in shelf.filters"
            :key="filter.value"
            type="button"
            :aria-pressed="shelf.value === filter.value"
            @click="setFilter(shelf.id, filter.value)"
          >{{ filter.label }}</button>
        </div>

        <div v-if="shelf.cards.length" class="shelf-carousel" :class="{ 'shelf-no-filters': !shelf.filters.length }">
          <ul
            :id="'home-' + shelf.id + '-track'"
            :ref="(track) => setTrack(shelf.id, track)"
            class="shelf-track"
            @scroll.passive="updateScroll(shelf.id)"
          >
            <li v-for="card in shelf.cards" :key="card.id" class="shelf-item">
              <router-link
                class="shelf-link"
                :to="{ name: shelf.route, query: { focus: String(card.id) } }"
                :title="card.title"
                :aria-label="card.title + '，' + card.badge"
              >
                <div class="shelf-cover" :class="{ 'shelf-portrait': shelf.id === 'role' }" :style="{ background: card.background }">
                  <img
                    :src="card.image"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    @error="$event.target.hidden = true"
                  />
                  <span v-if="card.duration" class="shelf-duration">{{ card.duration }}</span>
                  <span class="shelf-cover-action">
                    <PlayCircleFilled v-if="shelf.id === 'work' && mode === 'works'" aria-hidden="true" />
                    <ArrowUpOutlined v-else aria-hidden="true" />
                    {{ shelf.cardAction }}
                  </span>
                  <span class="shelf-tag" :data-tone="card.tone">{{ card.badge }}</span>
                </div>
                <div class="shelf-item-title">{{ card.title }}</div>
                <div class="shelf-item-meta">
                  <span v-if="card.detail">{{ card.detail }}</span>
                  <time v-if="card.date" :datetime="card.date.replace(' ', 'T')">{{ card.date }}</time>
                </div>
              </router-link>
            </li>
          </ul>
          <button
            v-if="scrollState[shelf.id].previous"
            type="button"
            class="shelf-scroll shelf-prev"
            :aria-label="'向左浏览' + shelf.label"
            :aria-controls="'home-' + shelf.id + '-track'"
            @click="moveTrack(shelf.id, -1)"
          ><LeftOutlined aria-hidden="true" /></button>
          <button
            v-if="scrollState[shelf.id].next"
            type="button"
            class="shelf-scroll shelf-next"
            :aria-label="'向右浏览' + shelf.label"
            :aria-controls="'home-' + shelf.id + '-track'"
            @click="moveTrack(shelf.id, 1)"
          ><RightOutlined aria-hidden="true" /></button>
        </div>
        <div v-else class="shelf-empty">
          <UserOutlined v-if="shelf.id === 'role'" aria-hidden="true" />
          <VideoCameraOutlined v-else aria-hidden="true" />
          <span>{{ shelf.emptyLabel }}</span>
          <button v-if="shelf.value" type="button" @click="setFilter(shelf.id, '')">查看全部</button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ArrowUpOutlined, LeftOutlined, PlayCircleFilled, RightOutlined, UserOutlined, VideoCameraOutlined } from '@ant-design/icons-vue'
import { assetRoleCategories, publicAssetRoles } from '../data/assetStore'
import { completedCreationVideos, creationTasks, generatedVideos } from '../data/creationWorkspace'
import { createTasks, taskStatusMap, videos } from '../data/mock'

const workTabs = computed(() => [
  { id: 'tasks', label: '我的 AI 任务', count: creationTasks.value.length },
  { id: 'works', label: '我的 AI 作品集', count: videos.length + generatedVideos.value.length }
])
const taskLabel = (status) => status === 'running' ? '生成中' : taskStatusMap[status].text
const allFilter = { value: '', label: '全部' }
const taskFilters = [
  allFilter,
  ...Object.keys(taskStatusMap).map((value) => ({ value, label: taskLabel(value) }))
]
const roleFilters = [
  allFilter,
  ...['青年女性', '中年女性', '老年女性', '青年男性', '中年男性', '老年男性'].map((label) => ({ value: label, label }))
]

const mode = ref('tasks')
const taskFilter = ref('')
const roleFilter = ref('')
const tabButtons = []
const trackElements = new Map()
const scrollState = reactive({
  work: { previous: false, next: false },
  role: { previous: false, next: false }
})
let resizeObserver

const coverPath = (id) => `/assets/home/work-${id}.webp`
const seedCoverIds = [1, 2, 3, 4, 6, 1]
const seedTaskCovers = new Map(createTasks.map(({ id }, index) => [id, seedCoverIds[index]]))
const taskCards = computed(() => {
  const results = new Map(completedCreationVideos.value.map((video) => [video.id, video]))
  return creationTasks.value.map((task) => {
    const seedCover = seedTaskCovers.get(task.id)
    const result = results.get(task.videoId)
    const quality = result?.resolution || result?.quality
    return {
      id: task.id,
      title: task.name,
      badge: quality === '1080P' ? quality : taskLabel(task.status),
      tone: quality === '1080P' ? 'high-definition' : task.status,
      filter: task.status,
      date: task.time,
      image: result?.poster || (seedCover ? coverPath(seedCover) : '/assets/home/launch-batch.webp')
    }
  })
})
const workCards = computed(() => [...generatedVideos.value, ...videos].map((video) => ({
  id: video.id,
  title: video.title,
  badge: video.resolution || video.quality,
  tone: (video.resolution || video.quality) === '1080P' ? 'high-definition' : 'quality',
  date: video.date,
  duration: video.duration,
  image: video.poster || coverPath(video.id),
  background: video.cover
})))
const roleCards = computed(() => {
  const categories = new Map(assetRoleCategories.value.map(({ id, label }) => [id, label]))
  return publicAssetRoles.map((role) => ({
    id: role.id,
    title: role.name,
    badge: role.type,
    tone: 'role',
    filter: role.type,
    detail: categories.get(role.category) ?? role.category,
    date: role.updatedAt,
    image: role.image,
    background: role.bg
  }))
})

const shelves = computed(() => {
  const showingWorks = mode.value === 'works'
  const value = showingWorks ? '' : taskFilter.value
  return [
    {
      id: 'work',
      label: showingWorks ? '我的 AI 作品集' : '我的 AI 任务',
      route: showingWorks ? 'videos' : 'records',
      allLabel: showingWorks ? '查看全部作品' : '查看全部任务',
      filterLabel: '任务状态',
      filters: showingWorks ? [] : taskFilters,
      value,
      cardAction: showingWorks ? '查看作品' : '任务详情',
      emptyLabel: showingWorks ? '暂无作品' : '该状态暂无任务',
      cards: showingWorks ? workCards.value : taskCards.value.filter((card) => !value || card.filter === value)
    },
    {
      id: 'role',
      label: 'AI 公共人物形象',
      route: 'role',
      allLabel: '查看公共角色库',
      filterLabel: '人物类型',
      filters: roleFilters,
      value: roleFilter.value,
      cardAction: '角色详情',
      emptyLabel: '该类型暂无公共角色',
      cards: roleCards.value.filter((card) => !roleFilter.value || card.filter === roleFilter.value)
    }
  ]
})

function setFilter(shelfId, value) {
  const filter = shelfId === 'role' ? roleFilter : taskFilter
  filter.value = value
}

function navigateTabs(event, index) {
  const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key]
  if (next === undefined) return

  event.preventDefault()
  mode.value = workTabs.value[next].id
  tabButtons[next]?.focus()
}

function updateScroll(shelfId) {
  const element = trackElements.get(shelfId)
  scrollState[shelfId].previous = Boolean(element && element.scrollLeft > 2)
  scrollState[shelfId].next = Boolean(element && element.scrollWidth - element.clientWidth - element.scrollLeft > 2)
}

function setTrack(shelfId, element) {
  const old = trackElements.get(shelfId)
  if (old === element) return
  if (old) resizeObserver?.unobserve(old)

  if (element) {
    trackElements.set(shelfId, element)
    resizeObserver?.observe(element)
  } else {
    trackElements.delete(shelfId)
  }
}

function resetScroll(shelfId) {
  const element = trackElements.get(shelfId)
  if (element) element.scrollLeft = 0
  updateScroll(shelfId)
}

function moveTrack(shelfId, direction) {
  const element = trackElements.get(shelfId)
  if (!element?.firstElementChild) return

  const tileWidth = element.firstElementChild.getBoundingClientRect().width
  const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0
  const step = Math.max(1, Math.floor(element.clientWidth / (tileWidth + gap)) - 1)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollBy({ left: direction * (tileWidth + gap) * step, behavior: reduceMotion ? 'auto' : 'smooth' })
}

watch([mode, taskFilter], () => resetScroll('work'), { flush: 'post' })
watch(roleFilter, () => resetScroll('role'), { flush: 'post' })

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      for (const id of trackElements.keys()) updateScroll(id)
    })
  }
  for (const [id, element] of trackElements) {
    resizeObserver?.observe(element)
    updateScroll(id)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<style scoped>
.home-asset-shelves {
  display: grid;
  min-width: 0;
  gap: 27px;
}

.home-shelf {
  min-width: 0;
}

.shelf-heading {
  display: flex;
  min-height: 47px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 1px solid #eae8f0;
}

.shelf-title {
  margin: 0;
  color: #262235;
  font-size: clamp(17px, 1.45vw, 21px);
  font-weight: 730;
  letter-spacing: -.012em;
}

.shelf-tabs {
  display: flex;
  align-self: stretch;
  gap: clamp(11px, 2vw, 28px);
}

.shelf-tabs button {
  position: relative;
  display: flex;
  align-items: baseline;
  align-self: stretch;
  justify-content: center;
  gap: 6px;
  padding: 9px 1px 11px;
  border: 0;
  background: transparent;
  color: #736d83;
  cursor: pointer;
  font-size: clamp(14px, 1.42vw, 20px);
  font-weight: 650;
  white-space: nowrap;
}

.shelf-tabs button[aria-selected='true'] {
  color: #262235;
  font-weight: 740;
}

.shelf-tabs button[aria-selected='true']::after {
  position: absolute;
  inset: auto 0 -1px;
  height: 3px;
  border-radius: 4px 4px 0 0;
  background: #7250ed;
  content: '';
}

.shelf-tabs span {
  min-width: 19px;
  padding: 1px 5px;
  border-radius: 9px;
  background: #f2eff7;
  color: #6b637f;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  text-align: center;
}

.shelf-tabs button[aria-selected='true'] span {
  background: #ede7ff;
  color: #5d3bc6;
}

.shelf-all-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  color: #655b79;
  font-size: 12px;
  white-space: nowrap;
}

.shelf-all-link:hover {
  color: #5d3bc6;
}

.shelf-all-link .anticon {
  font-size: 9px;
}

.shelf-filters {
  display: flex;
  min-height: 58px;
  flex-wrap: wrap;
  align-content: center;
  gap: 7px;
  padding: 11px 0;
}

.shelf-filters button {
  min-height: 29px;
  padding: 4px 13px;
  border: 1px solid #eae7f0;
  border-radius: 999px;
  background: #fff;
  color: #544e64;
  font-size: 12px;
  cursor: pointer;
}

.shelf-filters button:hover {
  border-color: #d7cbf9;
  color: #5d3bc6;
}

.shelf-filters button[aria-pressed='true'] {
  border-color: #ece5fb;
  background: #f2edff;
  color: #5337ad;
  font-weight: 660;
}

.shelf-carousel {
  position: relative;
  min-width: 0;
}

.shelf-no-filters { margin-top: 14px; }

.shelf-track {
  display: grid;
  grid-auto-columns: clamp(150px, calc((100% - 57px) / 5.35), 315px);
  grid-auto-flow: column;
  gap: 13px;
  min-width: 0;
  overflow-x: auto;
  padding: 0 0 4px;
  margin: 0;
  list-style: none;
  scroll-snap-type: x proximity;
  scrollbar-width: none;
}

.shelf-track::-webkit-scrollbar {
  display: none;
}

.shelf-item {
  min-width: 0;
  scroll-snap-align: start;
}

.shelf-link {
  display: block;
  color: #2d283c;
}

.shelf-link:focus-visible {
  outline: none;
}

.shelf-link:focus-visible .shelf-cover {
  outline: 3px solid #8668ff;
  outline-offset: -3px;
}

.shelf-cover {
  position: relative;
  display: grid;
  overflow: hidden;
  aspect-ratio: 3 / 4;
  isolation: isolate;
  border-radius: 9px;
  background: #e5ddf1;
}

.shelf-cover::after {
  position: absolute;
  inset: 46% 0 0;
  z-index: 0;
  background: linear-gradient(transparent, rgb(11 9 22 / 55%));
  pointer-events: none;
  content: '';
}

.shelf-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .25s ease;
}

.shelf-cover img[hidden] {
  display: none;
}

.shelf-portrait img {
  object-position: center top;
}

.shelf-link:hover .shelf-cover img,
.shelf-link:focus-visible .shelf-cover img {
  transform: scale(1.035);
}

.shelf-tag,
.shelf-duration {
  position: absolute;
  z-index: 1;
  border-radius: 6px;
  background: rgb(22 16 34 / 78%);
  color: #fff;
  font-size: 11px;
  line-height: 1.3;
  backdrop-filter: blur(5px);
}

.shelf-tag {
  inset: auto auto 10px 10px;
  padding: 4px 8px;
}

.shelf-duration {
  inset: 9px 9px auto auto;
  padding: 3px 6px;
  font-variant-numeric: tabular-nums;
}

.shelf-tag[data-tone='running'] { background: #5c43b4; }
.shelf-tag[data-tone='done'] { background: #176b4e; }
.shelf-tag[data-tone='failed'] { background: #9d3955; }
.shelf-tag[data-tone='high-definition'] { background: #f4edff; color: #4f329c; font-weight: 750; }

.shelf-cover-action {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 5px;
  max-width: calc(100% - 16px);
  padding: 7px 10px;
  border: 1px solid rgb(255 255 255 / 28%);
  border-radius: 999px;
  background: rgb(34 22 72 / 78%);
  color: #fff;
  font-size: 12px;
  white-space: nowrap;
  opacity: 0;
  transform: translate(-50%, -40%);
  transition: opacity .17s ease, transform .17s ease;
}

.shelf-link:hover .shelf-cover-action,
.shelf-link:focus-visible .shelf-cover-action {
  opacity: 1;
  transform: translate(-50%, -50%);
}

.shelf-item-title {
  margin-top: 8px;
  overflow: hidden;
  color: #312b41;
  font-size: 13px;
  font-weight: 660;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shelf-item-meta {
  margin-top: 3px;
  overflow: hidden;
  color: #756d84;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shelf-item-meta span + time {
  margin-left: 6px;
}

.shelf-scroll {
  position: absolute;
  top: 42%;
  z-index: 3;
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  padding: 0;
  border: 1px solid #ebe6f3;
  border-radius: 50%;
  background: #fff;
  color: #483e61;
  box-shadow: 0 3px 13px rgb(25 12 46 / 20%);
  cursor: pointer;
  transform: translateY(-50%);
}

.shelf-scroll:hover { color: #5d3bc6; }
.shelf-prev { left: 7px; }
.shelf-next { right: 7px; }

.shelf-empty {
  display: flex;
  min-height: 142px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  border: 1px dashed #ded6ef;
  border-radius: 10px;
  background: #faf8fd;
  color: #615873;
  font-size: 13px;
  text-align: center;
}

.shelf-empty .anticon {
  color: #7a57d6;
  font-size: 17px;
}

.shelf-empty button {
  padding: 1px 4px;
  border: 0;
  background: transparent;
  color: #5d3bc6;
  cursor: pointer;
  font: inherit;
}

.shelf-tabs button:focus-visible,
.shelf-filters button:focus-visible,
.shelf-scroll:focus-visible,
.shelf-empty button:focus-visible,
.shelf-all-link:focus-visible {
  outline: 2px solid #7250ed;
  outline-offset: 2px;
}

@media (max-width: 1150px) {
  .shelf-track {
    grid-auto-columns: clamp(142px, calc((100% - 39px) / 4.35), 223px);
  }
}

@media (max-width: 650px) {
  .shelf-track {
    grid-auto-columns: clamp(130px, calc((100% - 21px) / 2.35), 205px);
    gap: 10px;
  }

  .shelf-heading {
    flex-wrap: wrap;
    gap: 2px 12px;
  }

  .shelf-all-link {
    margin-left: auto;
    padding: 7px 0;
  }

  .shelf-tabs button { padding-block: 8px; }
  .shelf-scroll { width: 33px; height: 33px; }
  .shelf-filters button { padding-inline: 11px; }
}

@media (prefers-reduced-motion: reduce) {
  .shelf-cover img,
  .shelf-cover-action { transition: none; }
}
</style>
