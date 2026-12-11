<template>
  <div class="page">
    <PageHeader title="AI 视频创作记录"
      desc="查看任务进度、提交时的创作参数和对应成片。" />

    <div class="records-card">
      <div class="toolbar">
        <a-radio-group v-model:value="statusFilter" button-style="solid" class="status-tabs">
          <a-radio-button value="all">全部 <span class="tab-count">{{ batchTasks.length }}</span></a-radio-button>
          <a-radio-button value="queued">排队中 <span class="tab-count">{{ countOf('queued') }}</span></a-radio-button>
          <a-radio-button value="running">生成中 <span class="tab-count">{{ countOf('running') }}</span></a-radio-button>
          <a-radio-button value="done">已完成 <span class="tab-count">{{ countOf('done') }}</span></a-radio-button>
          <a-radio-button value="failed">失败 <span class="tab-count">{{ countOf('failed') }}</span></a-radio-button>
        </a-radio-group>
        <div class="tool-right">
          <a-input-search v-model:value="keyword" placeholder="搜索任务名称 / ID" style="width: 240px" allow-clear />
          <a-range-picker v-model:value="dateRange" format="YYYY-MM-DD" />
          <a-button aria-label="刷新创作记录" @click="refreshCreationTasks()"><ReloadOutlined /></a-button>
          <VideoViewToggle v-model="viewMode" />
        </div>
      </div>
      <div v-if="batchId" class="batch-filter">
        <span>当前批量任务 · {{ batchTasks.length }} 条视频</span>
        <a-button type="link" size="small" @click="clearBatch">查看全部任务</a-button>
      </div>

      <template v-if="viewMode === 'cards'">
        <ul v-if="cardTasks.length" class="record-grid">
          <li v-for="record in cardTasks" :key="record.id" class="record-card">
            <VideoCover :cover="previewCover(record)" emoji=""
              :badge="record.status === 'done' ? previewFor(record)?.resolution || previewFor(record)?.quality : ''"
              :duration="previewFor(record)?.duration" :pending="!previewFor(record)?.poster"
              :label="'查看任务 ' + record.name" @click="openTask(record)">
              <template v-if="!previewFor(record)?.poster" #placeholder><VideoCameraOutlined /></template>
            </VideoCover>
            <div class="record-card-info">
              <div class="record-card-heading">
                <button type="button" class="nc-title" @click="openTask(record)">{{ record.name }}</button>
                <a-tag :color="taskStatusMap[record.status].color">{{ statusLabel(record) }}</a-tag>
              </div>
              <div class="record-card-meta">
                <span>{{ record.size }}<template v-if="record.duration"> · {{ record.duration }} 秒</template></span>
                <time>{{ record.time }}</time>
              </div>
              <div v-if="record.status === 'running' || record.status === 'queued'" class="progress-cell card-progress">
                <a-progress :percent="record.progress" :size="['100%', 6]" :show-info="false" stroke-color="#7c5cff" />
                <span class="pc-num">{{ record.progress }}%</span>
              </div>
              <div class="record-card-actions">
                <template v-if="record.status === 'done'">
                  <a-button v-if="hasSavedVideo(record)" type="link" size="small" @click="goVideo(record)">查看成片</a-button>
                  <a-button v-else-if="canSaveVideo(record)" type="link" size="small" @click="goSave(record)">前往保存</a-button>
                  <span v-else class="muted">成片已移除</span>
                </template>
                <template v-else-if="record.status === 'failed'">
                  <a-button type="link" size="small" @click="openTask(record)">失败原因</a-button>
                  <a-button type="link" size="small" @click="retry(record)">重试</a-button>
                </template>
                <a-button v-else type="link" size="small" @click="openTask(record)">查看详情</a-button>
              </div>
            </div>
          </li>
        </ul>
        <a-empty v-else description="暂无匹配的创作记录" />
        <div v-if="filteredTasks.length > cardPageSize" class="card-pagination">
          <a-pagination v-model:current="cardPage" :total="filteredTasks.length" :page-size="cardPageSize" :show-size-changer="false" />
        </div>
      </template>

      <a-table v-else :columns="columns" :data-source="filteredTasks" :pagination="{ pageSize: 8, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" row-key="id" size="middle">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="name-cell">
              <span class="nc-thumb" aria-hidden="true">
                <img v-if="previewFor(record)?.poster" :src="previewFor(record).poster" alt="" />
                <VideoCameraOutlined v-else />
              </span>
              <div class="nc-content">
                <button type="button" class="nc-title" @click="openTask(record)">{{ record.name }}</button>
                <div v-if="record.snapshot?.prompt?.title" class="nc-prompt" :title="record.snapshot.prompt.title">
                  <span>提示词</span> {{ record.snapshot.prompt.title }}
                </div>
                <div class="nc-id">{{ record.id }}</div>
              </div>
            </div>
          </template>
          <template v-if="column.key === 'role'"><span class="cell-role">{{ record.role }}</span></template>
          <template v-if="column.key === 'size'">
            <a-tag class="size-tag">{{ record.size }}</a-tag>
            <span v-if="record.duration" class="cell-duration">{{ record.duration }} 秒</span>
            <span v-if="previewFor(record)?.resolution === '1080P' || previewFor(record)?.quality === '1080P'" class="resolution-tag">1080P</span>
          </template>
          <template v-if="column.key === 'progress'">
            <div class="progress-cell">
              <a-progress :percent="record.progress" :size="['100%', 8]" :showInfo="false"
                :strokeColor="record.status === 'failed' ? '#ff4d4f' : '#7c5cff'" />
              <span class="pc-num">{{ record.progress }}%</span>
            </div>
          </template>
          <template v-if="column.key === 'status'">
            <a-tag :color="taskStatusMap[record.status].color">{{ statusLabel(record) }}</a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <template v-if="record.status === 'done'">
              <template v-if="hasSavedVideo(record)">
                <a-button type="link" size="small" @click="goVideo(record)">查看成片</a-button>
                <a-button type="link" size="small" @click="recreate(record)">二次创作</a-button>
              </template>
              <a-button v-else-if="canSaveVideo(record)" type="link" size="small" @click="goSave(record)">前往保存</a-button>
              <span v-else class="muted">成片已移除</span>
            </template>
            <template v-else-if="record.status === 'failed'">
              <a-button type="link" size="small" @click="openTask(record)">失败原因</a-button>
              <a-button type="link" size="small" @click="retry(record)">重试</a-button>
            </template>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal :open="Boolean(detailTask)" title="任务详情" :width="680" @cancel="closeTask">
      <template v-if="detailTask">
        <h2 class="task-detail-name">{{ detailTask.name }}</h2>
        <video v-if="detailPreview?.sampleSrc" :key="detailPreview.id" class="record-preview-player"
          :src="detailPreview.sampleSrc" :poster="detailPreview.poster" :aria-label="detailTask.name" controls playsinline preload="metadata" />
        <img v-else-if="detailPreview?.poster" class="record-preview-player" :src="detailPreview.poster" :alt="detailTask.name" />
        <a-descriptions :column="2" size="small">
          <a-descriptions-item label="任务编号">{{ detailTask.id }}</a-descriptions-item>
          <a-descriptions-item label="创建时间">{{ detailTask.time }}</a-descriptions-item>
          <a-descriptions-item v-if="detailTask.batchId" label="批量任务编号" :span="2">{{ detailTask.batchId }}</a-descriptions-item>
          <a-descriptions-item label="画面比例">{{ detailTask.size }}</a-descriptions-item>
          <a-descriptions-item v-if="detailTask.resolution" label="清晰度">{{ detailTask.resolution }}</a-descriptions-item>
          <a-descriptions-item v-if="snapshot?.modelName" label="生成模型">{{ snapshot.modelName }}</a-descriptions-item>
          <a-descriptions-item v-if="detailTask.duration" label="时长">{{ detailTask.duration }} 秒</a-descriptions-item>
          <a-descriptions-item v-else label="角色">{{ detailTask.role }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-tag :color="taskStatusMap[detailTask.status].color">{{ statusLabel(detailTask) }}</a-tag>
            <span v-if="detailTask.attempt > 1" class="muted">第 {{ detailTask.attempt }} 次尝试</span>
          </a-descriptions-item>
          <a-descriptions-item label="创作进度">
            <a-progress :percent="detailTask.progress" class="task-detail-progress"
              :stroke-color="detailTask.status === 'failed' ? '#ff4d4f' : '#7c5cff'" />
          </a-descriptions-item>
        </a-descriptions>
        <a-alert v-if="detailTask.status === 'failed'" type="error" show-icon message="创作失败"
          :description="detailTask.error || '该任务生成失败，可以按提交时的参数重试。'" class="detail-alert" />
        <a-alert v-else-if="canSaveVideo(detailTask)" type="info" show-icon message="成片待保存到 AI 视频集" class="detail-alert" />
        <a-alert v-else-if="detailTask.status === 'done' && !hasSavedVideo(detailTask)" type="info" show-icon
          message="成片已从 AI 视频集移除" class="detail-alert" />

        <section v-if="snapshot" class="task-inputs" aria-labelledby="task-inputs-title">
          <h3 id="task-inputs-title">提交时的创作参数</h3>
          <a-descriptions :column="2" size="small">
            <a-descriptions-item label="视频场景">{{ snapshot.sceneName }}</a-descriptions-item>
            <a-descriptions-item label="知识库">{{ snapshot.knowledge?.name || '未使用' }}</a-descriptions-item>
          </a-descriptions>
          <div class="snapshot-media">
            <div v-for="group in snapshotAssets" :key="group.label" class="snapshot-group">
              <h4>{{ group.label }} <span class="muted">{{ group.items.length }}</span></h4>
              <ul>
                <li v-for="asset in group.items" :key="asset.id" :title="asset.name">
                  <img v-if="fileUrls[asset.blobId] || asset.src" :src="fileUrls[asset.blobId] || asset.src" alt="" loading="lazy" />
                  <span v-else-if="asset.cover" class="snapshot-icon" :style="{ background: asset.cover }" aria-hidden="true">{{ asset.emoji }}</span>
                  <PictureOutlined v-else aria-hidden="true" />
                  <span>{{ asset.name }}</span>
                </li>
              </ul>
            </div>
          </div>
          <div v-if="snapshot.prompt" class="snapshot-prompt">
            <h4>本条视频使用的提示词 <span class="muted">{{ snapshot.prompt.title }}</span></h4>
            <p>{{ snapshot.prompt.body }}</p>
          </div>
          <details v-if="snapshot.knowledge" class="snapshot-knowledge">
            <summary>查看提交时的知识库内容</summary>
            <p v-if="snapshot.knowledge.companyName">{{ snapshot.knowledge.companyName }}</p>
            <p v-if="snapshot.knowledge.companyIntroduction">{{ snapshot.knowledge.companyIntroduction }}</p>
            <p v-if="snapshot.knowledge.introduction && snapshot.knowledge.introduction !== snapshot.knowledge.companyIntroduction">
              {{ snapshot.knowledge.introduction }}
            </p>
            <p v-if="snapshot.knowledge.sellingPoints">{{ snapshot.knowledge.sellingPoints }}</p>
            <p v-if="snapshot.knowledge.productKeywords">{{ snapshot.knowledge.productKeywords }}</p>
          </details>
        </section>
      </template>
      <template #footer>
        <a-button @click="closeTask">关闭</a-button>
        <a-button v-if="detailTask?.status === 'done' && hasSavedVideo(detailTask)" @click="recreate(detailTask)">二次创作</a-button>
        <a-button v-if="detailTask?.status === 'done' && hasSavedVideo(detailTask)" type="primary" @click="goVideo(detailTask)">查看成片</a-button>
        <a-button v-if="canSaveVideo(detailTask)" type="primary" @click="goSave(detailTask)">前往保存</a-button>
        <a-button v-if="detailTask?.status === 'failed'" type="primary" @click="retry(detailTask)">按原参数重试</a-button>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { PictureOutlined, ReloadOutlined, VideoCameraOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoCover from '../components/VideoCover.vue'
import VideoViewToggle from '../components/VideoViewToggle.vue'
import { useAssetFileUrls } from '../data/assetStore'
import { taskStatusMap, videos as seedVideos } from '../data/mock'
import { completedCreationVideos, creationTasks, generatedVideos, refreshCreationTasks, retryCreationTask } from '../data/creationWorkspace'

const router = useRouter()
const route = useRoute()
const viewMode = ref('cards')
const cardPage = ref(1)
const cardPageSize = 8
const statusFilter = ref('all')
const keyword = ref('')
const dateRange = ref([])
const detailTaskId = ref(null)
const detailTask = computed(() => creationTasks.value.find(({ id }) => id === detailTaskId.value))
const snapshot = computed(() => detailTask.value?.snapshot)
const snapshotAssets = computed(() => snapshot.value ? [
  { label: '参考图', items: snapshot.value.images || [] },
  { label: '角色', items: snapshot.value.roles || [] }
] : [])
const fileUrls = useAssetFileUrls(computed(() => snapshotAssets.value.flatMap(({ items }) => items)))
const batchId = computed(() => typeof route.query.batch === 'string' ? route.query.batch : '')
const batchTasks = computed(() => batchId.value
  ? creationTasks.value.filter((task) => task.batchId === batchId.value)
  : creationTasks.value)
const savedVideoIds = computed(() => new Set([...seedVideos, ...generatedVideos.value].map(({ id }) => String(id))))
const previewsById = computed(() => new Map([
  ...seedVideos.map((video) => [String(video.id), video.id === 3
    ? { ...video, poster: '/assets/materials/interior.webp' }
    : video]),
  ...completedCreationVideos.value.map((video) => [String(video.id), video])
]))
const previewFor = (task) => task?.status === 'done' ? previewsById.value.get(String(task.videoId)) : undefined
const detailPreview = computed(() => previewFor(detailTask.value))
const hasSavedVideo = (task) => savedVideoIds.value.has(String(task.videoId))
const canSaveVideo = (task) => Boolean(task?.batchId && previewFor(task) && !hasSavedVideo(task))
const statusLabel = (task) => task.status === 'running' ? '生成中' : taskStatusMap[task.status].text
function previewCover(task) {
  const poster = previewFor(task)?.poster
  return poster ? `url(${poster}) center / cover` : '#f2edfc'
}

const openTask = (task) => { detailTaskId.value = task.id }
const closeTask = () => {
  detailTaskId.value = null
  if (typeof route.query.focus === 'string') {
    router.replace({ query: { ...route.query, focus: undefined } })
  }
}
const clearBatch = () => router.replace({ query: { ...route.query, batch: undefined } })

watch(() => route.query.focus, (focus) => {
  detailTaskId.value = typeof focus === 'string' ? focus : null
}, { immediate: true })
watch(batchId, () => { statusFilter.value = 'all' })

const countOf = (status) => batchTasks.value.filter((task) => task.status === status).length
const filteredTasks = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  const [from, to] = dateRange.value || []
  const firstDay = from?.format('YYYY-MM-DD')
  const lastDay = to?.format('YYYY-MM-DD')
  return batchTasks.value.filter((task) => {
    const date = task.time.slice(0, 10)
    return (statusFilter.value === 'all' || task.status === statusFilter.value)
      && (!search || `${task.name} ${task.id}`.toLowerCase().includes(search))
      && (!firstDay || (date >= firstDay && date <= lastDay))
  })
})

const cardTasks = computed(() => filteredTasks.value.slice((cardPage.value - 1) * cardPageSize, cardPage.value * cardPageSize))
watch([statusFilter, keyword, dateRange, batchId], () => { cardPage.value = 1 })

const columns = [
  { title: '任务名称', key: 'name', width: '28%' },
  { title: '角色', key: 'role', width: '9%' },
  { title: '比例 / 时长', key: 'size', width: '12%' },
  { title: '进度', key: 'progress', width: '18%' },
  { title: '状态', key: 'status', width: '11%' },
  { title: '创建时间', dataIndex: 'time', key: 'time', width: '15%' },
  { title: '操作', key: 'action', width: '16%' }
]

const goVideo = (task) => router.push({ name: 'videos', query: { focus: String(task.videoId) } })
const goSave = (task) => router.push({ name: 'batch', query: { batch: task.batchId } })
const recreate = (task) => router.push({ name: 'recreate', query: { video: String(task.videoId) } })
const retry = (task) => {
  if (retryCreationTask(task.id)) message.success('已按原参数重新提交')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.records-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.status-tabs :deep(.ant-radio-button-wrapper) { font-size: 12px; }
.tab-count { background: rgba(0,0,0,0.06); border-radius: 8px; padding: 0 5px; font-size: 10px; margin-left: 2px; }
.tool-right { display: flex; align-items: center; gap: 10px; }
.batch-filter { display: flex; align-items: center; justify-content: space-between; padding: 5px 12px; margin-bottom: 12px; border-radius: 7px; background: #f6f2ff; color: #5b447f; font-size: 12px; }
.name-cell { display: flex; align-items: center; gap: 10px; }
.nc-thumb { width: 34px; height: 34px; border-radius: 7px; background: #f3efff; display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
.nc-thumb img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.nc-content { min-width: 0; }
.nc-title { padding: 0; border: 0; background: none; color: inherit; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
.nc-title:hover { color: var(--primary-deep); }
.nc-prompt { margin-top: 2px; color: var(--text-sub); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nc-prompt span { margin-right: 3px; }
.nc-id { font-size: 10px; color: var(--text-sub); margin-top: 2px; }
.record-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; list-style: none; margin: 0; padding: 0; }
.record-card { overflow: hidden; border: 1px solid var(--border); border-radius: 10px; }
.record-card :deep(.video-cover) { border-radius: 0; aspect-ratio: 16 / 9; }
.record-card-info { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.record-card-heading, .record-card-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.record-card-heading .ant-tag { flex: none; margin: 0; font-size: 10px; }
.record-card-heading .nc-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.record-card-meta { color: var(--text-sub); font-size: 11px; }
.record-card-actions { display: flex; align-items: center; margin-left: -8px; min-height: 24px; }
.record-card-actions .muted { padding-left: 8px; }
.card-progress { margin: 2px 0 0; }
.card-pagination { display: flex; justify-content: flex-end; margin-top: 16px; }
.record-preview-player { display: block; width: 100%; max-height: 240px; object-fit: contain; background: #171424; border-radius: 8px; margin: 0 0 14px; }
.resolution-tag { display: inline-block; margin-left: 6px; padding: 0 5px; border-radius: 4px; color: #fff; background: #5733a9; font-size: 10px; font-weight: 750; white-space: nowrap; }
.task-detail-name { margin: 16px 0; font-size: 16px; font-weight: 650; }
.task-detail-progress { width: min(100%, 225px); }
.detail-alert { margin-top: 8px; }
.task-inputs { margin-top: 16px; padding: 14px; border: 1px solid #e9e2f6; border-radius: 9px; background: #faf8ff; }
.task-inputs h3 { margin: 0 0 9px; font-size: 14px; font-weight: 650; }
.task-inputs h4 { margin: 0 0 7px; font-size: 12px; font-weight: 600; }
.snapshot-media { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 7px 0 12px; }
.snapshot-group ul { display: flex; flex-wrap: wrap; gap: 5px; max-height: 120px; overflow: auto; margin: 0; padding: 0; list-style: none; }
.snapshot-group li { display: flex; align-items: center; gap: 5px; min-width: 0; max-width: 100%; padding: 3px 6px; border: 1px solid #e8e1f4; border-radius: 5px; background: #fff; font-size: 11px; }
.snapshot-group li span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.snapshot-group img { width: 22px; height: 22px; border-radius: 3px; object-fit: cover; }
.snapshot-icon { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 3px; flex-shrink: 0; }
.snapshot-prompt p, .snapshot-knowledge p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.snapshot-prompt p { max-height: 156px; overflow: auto; padding: 9px; border: 1px solid #e8e1f4; border-radius: 6px; background: #fff; font-size: 12px; }
.snapshot-knowledge { margin-top: 9px; font-size: 12px; }
.snapshot-knowledge summary { cursor: pointer; color: var(--primary-deep); }
.snapshot-knowledge p { margin-top: 6px; }
.muted, .cell-duration { color: var(--text-sub); font-size: 11px; }
.cell-duration { margin-left: 6px; white-space: nowrap; }
.cell-role { font-size: 12px; }
.size-tag { font-size: 10px; margin: 0; color: var(--primary-deep); background: #f3efff; border-color: #e6ddff; }
.progress-cell { display: flex; align-items: center; gap: 8px; }
.progress-cell :deep(.ant-progress) { flex: 1; margin: 0; }
.pc-num { font-size: 11px; color: var(--text-sub); width: 34px; text-align: right; }
</style>
