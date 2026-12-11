<template>
  <main class="batch-page">
    <PageHeader title="AI 视频批量创作任务" desc="选用已启用的场景，设置比例、模型和数量，生成后将成片保存到视频集。">
      <template #actions>
        <a-button v-if="currentBatchId" type="primary" @click="startNewTask">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          新建任务
        </a-button>
      </template>
    </PageHeader>

    <div class="batch-grid">
      <section class="batch-panel" aria-labelledby="task-settings-heading">
        <h2 id="task-settings-heading">{{ currentBatchId ? '任务配置' : '创建任务' }}</h2>

        <template v-if="currentBatchId">
          <dl class="settings-summary">
            <div><dt>场景</dt><dd>{{ firstTask.snapshot?.sceneName || '历史场景' }}</dd></div>
            <div><dt>视频比例</dt><dd>{{ batchRatios }}</dd></div>
            <div v-if="firstTask.duration"><dt>单条时长</dt><dd>{{ firstTask.duration }} 秒</dd></div>
            <div v-if="firstTask.snapshot?.modelName"><dt>生成模型</dt><dd>{{ firstTask.snapshot.modelName }}</dd></div>
            <div v-if="firstTask.resolution"><dt>清晰度</dt><dd>{{ firstTask.resolution }}</dd></div>
            <div><dt>生成数量</dt><dd>{{ batchTasks.length }} 条</dd></div>
          </dl>
        </template>

        <form v-else class="task-form" @submit.prevent="createTask">
          <div class="task-field">
            <label for="batch-scene">场景配置</label>
            <a-select
              id="batch-scene"
              v-model:value="sceneId"
              :options="sceneOptions"
              placeholder="请选择已启用的场景"
              option-filter-prop="label"
              show-search
            />
            <router-link class="scene-link" :to="sceneEditor">{{ sceneId ? '编辑场景配置' : '前往场景列表' }} <ArrowRightOutlined aria-hidden="true" /></router-link>
          </div>

          <a-alert v-if="unavailableRouteScene" type="warning" show-icon message="带入的场景已停用或删除，请重新选择场景。" />
          <a-alert v-if="sceneId && sceneInput.issues.length" type="warning" show-icon message="请检查场景配置">
            <template #description>
              <ul class="scene-issues">
                <li v-for="issue in sceneInput.issues" :key="issue">{{ issue }}</li>
              </ul>
            </template>
          </a-alert>

          <div v-if="sceneInput.scene">
            <dl class="settings-summary">
              <div><dt>参考图</dt><dd>{{ sceneInput.images.length }} 张</dd></div>
              <div><dt>角色</dt><dd>{{ roleNames || '未选择' }}</dd></div>
              <div><dt>知识库</dt><dd>{{ sceneInput.knowledge?.name || '不使用知识库' }}</dd></div>
              <div><dt>单条时长</dt><dd>{{ sceneInput.duration }} 秒</dd></div>
            </dl>
            <details v-if="promptCount" class="prompt-preview">
              <summary>场景提示词（{{ promptCount }} 条）</summary>
              <p>{{ promptCount > 1 ? '每条视频随机分配一条提示词，用完一轮后重新打乱。' : '本次视频使用场景中的这条提示词。' }}</p>
              <details v-for="prompt in sceneInput.prompts" :key="prompt.id">
                <summary>{{ prompt.title }}</summary>
                <p class="prompt-body">{{ prompt.body }}</p>
              </details>
            </details>
          </div>

          <fieldset class="task-field">
            <legend>视频比例</legend>
            <a-checkbox-group v-model:value="sizes" class="ratio-options">
              <a-checkbox v-for="ratio in creationRatios" :key="ratio.value" :value="ratio.value" class="ratio-option">
                <span>{{ ratio.label }} <strong>{{ ratio.value }}</strong></span>
              </a-checkbox>
            </a-checkbox-group>
            <p class="field-hint">横屏和竖屏可同时选择。</p>
          </fieldset>

          <fieldset class="task-field">
            <legend>生成模型</legend>
            <a-radio-group v-model:value="modelId" class="model-options">
              <a-radio v-for="model in creationModels" :key="model.id" :value="model.id" class="model-option">
                <span class="model-info">
                  <span class="model-title">
                    <strong>{{ model.name }}</strong>
                    <a-tag :color="model.resolution === '1080P' ? 'purple' : 'default'">{{ model.resolution }}</a-tag>
                  </span>
                  <small>{{ model.points }} 点/条 · 当前余额约可生成 {{ modelCapacity(model) }} 条</small>
                </span>
              </a-radio>
            </a-radio-group>
          </fieldset>

          <div class="task-field">
            <label for="batch-count">{{ sizes.length > 1 ? '每种比例生成数量' : '生成数量' }}</label>
            <a-input-number id="batch-count" v-model:value="count" :min="1" :max="maxPerRatio" :precision="0" addon-after="条" />
            <p class="field-hint">共 {{ outputCount }} 条视频 · 单次任务最多 50 条</p>
          </div>

          <div class="cost-summary">
            <div><strong>预计消耗算力</strong><small>当前余额 {{ remainingCreationPoints.toLocaleString() }} 点</small></div>
            <strong>{{ estimatedCost.toLocaleString() }} 点</strong>
          </div>
          <a-alert v-if="estimatedCost > remainingCreationPoints" message="算力不足，请调整生成数量或模型。" type="warning" show-icon />
          <a-button html-type="submit" type="primary" block :disabled="!canCreate" :loading="submitting">
            <template #icon><ThunderboltOutlined aria-hidden="true" /></template>
            创建任务
          </a-button>
        </form>
      </section>

      <section class="batch-panel results-panel" aria-labelledby="task-results-heading">
        <div class="results-header">
          <div>
            <h2 id="task-results-heading">本次任务</h2>
            <p v-if="batchTasks.length" class="task-progress-summary" aria-live="polite">
              已完成 {{ doneCount }}/{{ batchTasks.length }} 条
              <span v-if="runningCount"> · {{ runningCount }} 条生成中</span>
              <span v-if="failedCount"> · {{ failedCount }} 条失败</span>
            </p>
          </div>
          <div v-if="batchTasks.length" class="results-actions">
            <VideoViewToggle v-model="viewMode" size="small" />
            <a-button type="primary" :disabled="!pendingVideos.length" @click="openSave(pendingVideos)">
              <SaveOutlined aria-hidden="true" /> 保存结果<span v-if="pendingVideos.length">（{{ pendingVideos.length }}）</span>
            </a-button>
          </div>
        </div>

        <a-progress v-if="batchTasks.length" class="results-progress" :percent="completedPercent" :show-info="false" stroke-color="#7855ef" />
        <div v-if="batchTasks.length" class="task-results" :class="{ 'task-results-list': viewMode === 'list' }">
          <article v-for="task in batchTasks" :key="task.id" class="task-video">
            <button
              v-if="videoById.get(task.videoId)"
              type="button"
              class="result-cover"
              :aria-label="'预览 ' + task.name"
              @click="previewVideo = videoById.get(task.videoId)"
            >
              <img :src="videoById.get(task.videoId).poster" alt="" loading="lazy">
              <span v-if="task.resolution === '1080P'" class="quality-badge">1080P</span>
              <PlayCircleFilled class="result-play" aria-hidden="true" />
              <span class="result-duration">{{ videoById.get(task.videoId).duration }}</span>
            </button>
            <div v-else class="result-cover result-placeholder">
              <LoadingOutlined v-if="task.status === 'running'" aria-hidden="true" />
              <VideoCameraOutlined v-else aria-hidden="true" />
              <span>{{ taskStatusMap[task.status].text }}</span>
            </div>
            <div class="task-video-body">
              <div class="task-video-title">
                <router-link :to="{ name: 'records', query: { focus: task.id } }" :title="task.name">{{ task.name }}</router-link>
                <a-tag v-if="task.status !== 'done'" :color="taskStatusMap[task.status].color">{{ taskStatusMap[task.status].text }}</a-tag>
              </div>
              <div class="task-meta">{{ [task.size, task.duration && task.duration + ' 秒', task.resolution].filter(Boolean).join(' · ') }}</div>
              <div v-if="task.snapshot?.prompt" class="task-prompt" :title="task.snapshot.prompt.title">提示词 · {{ task.snapshot.prompt.title }}</div>
              <div v-if="task.status === 'done'" class="task-card-actions">
                <router-link v-if="savedById.has(task.videoId)" :to="{ name: 'videos', query: { focus: task.videoId, folder: savedById.get(task.videoId).folderId || uncategorizedVideoFolder } }">查看已保存成片</router-link>
                <a-button v-else-if="videoById.has(task.videoId)" type="link" size="small" @click="openSave([videoById.get(task.videoId)])">保存此视频</a-button>
                <span v-else>成片已移除</span>
              </div>
              <div v-if="task.status === 'failed'" class="task-card-actions">
                <span>{{ task.error }}</span>
                <a-button type="link" size="small" @click="retryCreationTask(task.id)">重试</a-button>
              </div>
            </div>
          </article>
        </div>
        <a-empty v-else class="batch-empty" :image="Empty.PRESENTED_IMAGE_SIMPLE" description="创建任务后可在这里查看进度和成片" />
        <div class="records-link">
          <router-link :to="{ name: 'records', query: currentBatchId ? { batch: currentBatchId } : {} }">
            {{ currentBatchId ? '查看本次创作记录' : '查看全部创作记录' }} <ArrowRightOutlined aria-hidden="true" />
          </router-link>
        </div>
      </section>
    </div>

    <a-modal :open="Boolean(previewVideo)" :title="previewVideo?.title" :footer="null" destroy-on-close @cancel="previewVideo = null">
      <video v-if="previewVideo" class="result-player" :src="previewVideo.sampleSrc" :poster="previewVideo.poster" controls preload="metadata" playsinline />
      <p class="field-hint">原型示例预览 · 任务规格 {{ previewVideo?.size }}<template v-if="previewVideo?.resolution"> · {{ previewVideo.resolution }}</template></p>
    </a-modal>

    <a-modal v-model:open="saveOpen" title="保存成片到 AI 视频集" ok-text="保存成片" cancel-text="取消" @ok="saveVideos">
      <p class="save-count">共 {{ selectedVideos.length }} 条成片</p>
      <div class="folder-field">
        <label for="save-video-folder">保存位置</label>
        <div class="folder-row">
          <a-select id="save-video-folder" v-model:value="targetFolder" :options="folderOptions" />
          <a-button @click="showNewFolder = !showNewFolder"><PlusOutlined aria-hidden="true" /> 新建文件夹</a-button>
        </div>
      </div>
      <form v-if="showNewFolder" class="folder-create" @submit.prevent="addFolder">
        <a-input v-model:value="folderName" placeholder="例如：卡式炉" aria-label="文件夹名称" :maxlength="40" @update:value="folderError = ''" />
        <a-button html-type="submit">创建文件夹</a-button>
        <p v-if="folderError" class="folder-error" role="alert">{{ folderError }}</p>
      </form>
    </a-modal>
  </main>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Empty, message } from 'ant-design-vue'
import {
  ArrowRightOutlined, LoadingOutlined, PlayCircleFilled, PlusOutlined, SaveOutlined, ThunderboltOutlined, VideoCameraOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoViewToggle from '../components/VideoViewToggle.vue'
import {
  completedCreationVideos, creationModels, creationRatios, creationTasks, generatedVideos, inspectCreationScene,
  remainingCreationPoints, retryCreationTask, saveCreationVideos, submitCreationBatch
} from '../data/creationWorkspace'
import { savedVideoScenes } from '../data/sceneWorkspace'
import { createVideoFolder, uncategorizedVideoFolder, videoFolderName, videoFolders } from '../data/videoFolders'
import { taskStatusMap } from '../data/mock'

const route = useRoute()
const router = useRouter()
const sceneId = ref()
const sizes = ref(['9:16'])
const modelId = ref('v4')
const count = ref(1)
const submitting = ref(false)
const viewMode = ref('cards')
const previewVideo = ref(null)
const saveOpen = ref(false)
const selectedVideos = ref([])
const targetFolder = ref(uncategorizedVideoFolder)
const showNewFolder = ref(false)
const folderName = ref('')
const folderError = ref('')

const enabledScenes = computed(() => savedVideoScenes.value.filter(({ status }) => status === 'active'))
const sceneOptions = computed(() => enabledScenes.value.map(({ id, name }) => ({ value: id, label: name })))
const unavailableRouteScene = computed(() => !sceneId.value && typeof route.query.scene === 'string'
  && !enabledScenes.value.some(({ id }) => id === route.query.scene))
const sceneInput = computed(() => inspectCreationScene(sceneId.value))
const sceneEditor = computed(() => ({
  name: 'scene',
  query: sceneInput.value.scene ? { edit: sceneInput.value.scene.id } : { tab: 'list' }
}))
const roleNames = computed(() => sceneInput.value.roles.map(({ name }) => name).join('、'))
const promptCount = computed(() => sceneInput.value.prompts.length)
const selectedModel = computed(() => creationModels.find(({ id }) => id === modelId.value))
const maxPerRatio = computed(() => Math.floor(50 / Math.max(sizes.value.length, 1)))
const outputCount = computed(() => (count.value || 0) * sizes.value.length)
const estimatedCost = computed(() => outputCount.value * (selectedModel.value?.points || 0))
const canCreate = computed(() => Boolean(sceneId.value && promptCount.value && !sceneInput.value.issues.length
  && sizes.value.length && Number.isInteger(count.value) && count.value >= 1 && count.value <= maxPerRatio.value
  && selectedModel.value && estimatedCost.value <= remainingCreationPoints.value))

const batchTasks = computed(() => typeof route.query.batch === 'string'
  ? creationTasks.value.filter(({ batchId }) => batchId === route.query.batch)
  : [])
const firstTask = computed(() => batchTasks.value[0])
const currentBatchId = computed(() => firstTask.value?.batchId)
const batchRatios = computed(() => [...new Set(batchTasks.value.map(({ size }) => size))].join('、'))
const doneCount = computed(() => batchTasks.value.filter(({ status }) => status === 'done').length)
const runningCount = computed(() => batchTasks.value.filter(({ status }) => status === 'running').length)
const failedCount = computed(() => batchTasks.value.filter(({ status }) => status === 'failed').length)
const completedPercent = computed(() => Math.round(doneCount.value / Math.max(1, batchTasks.value.length) * 100))
const videoById = computed(() => new Map(completedCreationVideos.value.map((video) => [video.id, video])))
const savedById = computed(() => new Map(generatedVideos.value.map((video) => [video.id, video])))
const pendingVideos = computed(() => batchTasks.value
  .map(({ videoId }) => videoById.value.get(videoId))
  .filter((video) => video && !savedById.value.has(video.id)))
const folderOptions = computed(() => [{ value: uncategorizedVideoFolder, label: '未分类' }, ...videoFolders.value.map(({ id, name }) => ({
  value: id, label: name
}))])

watch(() => route.query.scene, (id) => {
  if (route.name === 'batch') sceneId.value = enabledScenes.value.find((scene) => scene.id === id)?.id
}, { immediate: true })

watch(maxPerRatio, (max) => {
  if (count.value > max) count.value = max
})

function modelCapacity(model) {
  return Math.floor(remainingCreationPoints.value / model.points).toLocaleString()
}

async function createTask() {
  if (!canCreate.value || submitting.value) return
  submitting.value = true
  try {
    const { batchId, tasks } = submitCreationBatch({
      sceneId: sceneId.value,
      count: count.value,
      sizes: sizes.value,
      modelId: modelId.value
    })
    await router.replace({ name: 'batch', query: { batch: batchId } })
    message.success(`任务已提交，共 ${tasks.length} 条视频`)
  } catch (error) {
    message.warning(error.message)
  } finally {
    submitting.value = false
  }
}

function startNewTask() {
  const previousScene = firstTask.value?.snapshot?.sceneId
  sizes.value = ['9:16']
  modelId.value = 'v4'
  count.value = 1
  viewMode.value = 'cards'
  router.replace({ name: 'batch', query: enabledScenes.value.some(({ id }) => id === previousScene) ? { scene: previousScene } : {} })
}

function openSave(videos) {
  selectedVideos.value = videos
  targetFolder.value = uncategorizedVideoFolder
  showNewFolder.value = false
  folderName.value = ''
  folderError.value = ''
  saveOpen.value = true
}

function addFolder() {
  const folder = createVideoFolder(folderName.value)
  if (!folder) {
    folderError.value = '请输入文件夹名称，未分类为默认位置。'
    return
  }
  targetFolder.value = folder.id
  showNewFolder.value = false
  folderName.value = ''
}

function saveVideos() {
  const folderId = targetFolder.value === uncategorizedVideoFolder ? null : targetFolder.value
  if (!saveCreationVideos(selectedVideos.value.map(({ id }) => id), folderId)) {
    message.warning('成片或文件夹已变更，请关闭后重新选择。')
    return
  }
  saveOpen.value = false
  message.success(`已保存 ${selectedVideos.value.length} 条成片至「${videoFolderName(folderId)}」`)
}
</script>

<style scoped>
.batch-page { max-width: 1440px; margin: 0 auto; }
.batch-grid { display: grid; grid-template-columns: minmax(350px, 400px) minmax(0, 1fr); gap: 16px; align-items: start; }
.batch-panel { background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 20px; }
.batch-panel h2 { margin: 0; font-size: 16px; font-weight: 700; }
.task-form { display: grid; gap: 16px; margin-top: 16px; }
.task-field { display: grid; gap: 6px; min-width: 0; border: 0; padding: 0; margin: 0; }
.task-field label:not(.ant-radio-wrapper, .ant-checkbox-wrapper), .task-field legend, .folder-field label { font-size: 13px; font-weight: 650; }
.task-field legend { padding: 0; margin-bottom: 6px; }
.task-field :is(.ant-select, .ant-input-number-group-wrapper) { width: 100%; }
.scene-link, .field-hint { margin: 0; font-size: 12px; }
.field-hint { color: var(--text-sub); }
.scene-issues { padding-inline-start: 17px; margin: 5px 0 0; }
.settings-summary { display: grid; gap: 7px; margin: 0; padding: 12px; background: #faf8ff; border: 1px solid #efe9ff; border-radius: 8px; }
.batch-panel > .settings-summary { margin-top: 14px; }
.settings-summary div { display: grid; grid-template-columns: 6em minmax(0, 1fr); gap: 8px; font-size: 12px; }
.settings-summary dt { color: var(--text-sub); }
.settings-summary dd { margin: 0; text-align: right; overflow-wrap: anywhere; }
.prompt-preview { margin-top: 8px; color: var(--primary-deep); font-size: 12px; }
.prompt-preview summary { cursor: pointer; }
.prompt-preview details { margin: 5px 0 0 10px; }
.prompt-preview p { margin: 4px 0; color: var(--text-sub); }
.prompt-body { overflow-wrap: anywhere; white-space: pre-wrap; max-height: 140px; overflow: auto; }
.ratio-options, .model-options { display: grid; gap: 7px; }
.ratio-options { grid-template-columns: 1fr 1fr; }
.ratio-option, .model-option { align-items: center; margin-inline-start: 0; padding: 9px 10px; border: 1px solid var(--border); border-radius: 8px; }
.ratio-option:has(.ant-checkbox-checked), .model-option:has(.ant-radio-checked) { border-color: #baa5ff; background: #f8f5ff; }
.ratio-option strong { margin-inline-start: 3px; }
.model-option :deep(.ant-radio + span) { flex: 1; padding-inline-end: 0; }
.model-info, .cost-summary > div { display: grid; gap: 3px; }
.model-title { display: flex; gap: 5px; align-items: center; justify-content: space-between; }
.model-title .ant-tag { margin: 0; }
.model-info small, .cost-summary small { color: var(--text-sub); font-size: 11px; }
.cost-summary { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #f6f1ff; padding: 10px 12px; border-radius: 8px; }
.cost-summary > strong { color: var(--primary-deep); white-space: nowrap; }
.results-header, .results-actions { display: flex; align-items: center; gap: 10px; }
.results-header { justify-content: space-between; }
.task-progress-summary { margin: 4px 0 0; color: var(--text-sub); font-size: 12px; }
.results-progress { margin: 8px 0 12px; }
.task-results { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 11px; }
.task-results-list { grid-template-columns: 1fr; }
.task-video { min-width: 0; overflow: hidden; border: 1px solid var(--border); border-radius: 10px; }
.result-cover { position: relative; display: block; width: 100%; background: #f3effb; padding: 0; border: 0; aspect-ratio: 16 / 9; overflow: hidden; cursor: pointer; }
.result-cover img { width: 100%; height: 100%; object-fit: cover; }
.result-placeholder { display: grid; gap: 7px; place-content: center; text-align: center; color: #735caf; cursor: default; }
.result-placeholder .anticon { display: block; margin: auto; font-size: 22px; }
.quality-badge, .result-duration { position: absolute; color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 650; }
.quality-badge { top: 8px; left: 8px; background: #6743d5; }
.result-duration { bottom: 8px; right: 8px; background: #1a142dcc; }
.result-play { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: white; font-size: 34px; filter: drop-shadow(0 2px 6px #1a142d99); }
.task-video-body { min-width: 0; padding: 10px; display: grid; gap: 5px; align-content: center; }
.task-video-title { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
.task-video-title .ant-tag { margin: 0; flex-shrink: 0; }
.task-video-title a { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text-main); font-weight: 650; }
.task-card-actions, .task-meta, .task-prompt { color: var(--text-sub); font-size: 12px; }
.task-prompt { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.task-card-actions :deep(.ant-btn-link) { padding: 0; }
.task-results-list .task-video { display: grid; grid-template-columns: 150px minmax(0, 1fr); align-items: center; }
.batch-empty { padding: 38px 0 28px; }
.records-link { margin-top: 16px; text-align: right; font-size: 12px; }
.result-player { display: block; width: 100%; border-radius: 8px; background: #191720; margin-bottom: 8px; }
.save-count { color: var(--text-sub); }
.folder-field { display: grid; gap: 7px; }
.folder-row, .folder-create { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.folder-create { margin-top: 10px; }
.folder-error { margin: 0; grid-column: 1 / -1; color: #b53a53; }
</style>
