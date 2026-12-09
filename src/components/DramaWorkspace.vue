<template>
  <div class="drama-workspace">
    <div class="studio-grid" :inert="tourOpen || undefined">
      <section ref="scriptTourTarget" class="studio-panel source-panel" aria-label="创作内容">
        <div ref="tourTabs" class="studio-tabs" role="tablist" aria-label="创作内容">
          <button
            v-for="tab in tabs"
            :id="`studio-tab-${tab.id}`"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.id"
            :tabindex="activeTab === tab.id ? 0 : -1"
            aria-controls="studio-source-content"
            @click="activeTab = tab.id"
            @keydown="navigateTabs($event, tab.id)"
          >
            <component :is="tab.icon" aria-hidden="true" />{{ tab.label }}
          </button>
        </div>

        <div id="studio-source-content" class="source-content" role="tabpanel" :aria-labelledby="`studio-tab-${activeTab}`">
          <template v-if="activeTab === 'script'">
            <div class="studio-row">
              <label for="drama-script">剧本正文</label>
              <div class="studio-actions">
                <button v-if="!episode.script && !episode.shots.length && !episodeAssets.length" type="button" class="quiet-link" @click="loadExample">载入示例</button>
                <a-button size="small" @click="scriptFile.click()"><UploadOutlined aria-hidden="true" /> 导入剧本</a-button>
                <input ref="scriptFile" type="file" accept=".txt,.md,text/plain,text/markdown" hidden @change="importScript" />
              </div>
            </div>
            <textarea id="drama-script" v-model="episode.script" :maxlength="scriptLimit" class="studio-textarea script-area" placeholder="写下剧情、人物对白和镜头说明。每行可拆成一个分镜。" />
            <div class="studio-row source-footer">
              <small>{{ episode.script.length }} / {{ scriptLimit }}</small>
              <span ref="splitTourTarget" class="split-tour-target">
                <a-button type="primary" :disabled="!episode.script.trim()" @click="splitScript"><VideoCameraOutlined aria-hidden="true" /> 拆分分镜</a-button>
              </span>
            </div>
          </template>

          <template v-else-if="isAssetTab">
            <div class="studio-row">
              <h2>{{ activeLabel }} <small>{{ currentAssets.length }} 项</small></h2>
              <div class="studio-actions">
                <a-button size="small" @click="catalogOpen = true"><PlusOutlined aria-hidden="true" /> 添加{{ activeLabel }}</a-button>
                <a-button type="primary" size="small" @click="openAssetDialog('generate')"><ThunderboltOutlined aria-hidden="true" /> AI 生成{{ activeLabel }}</a-button>
              </div>
            </div>
            <div v-if="currentAssets.length" class="asset-grid">
              <button
                v-for="asset in currentAssets"
                :key="asset.id"
                type="button"
                class="asset-card"
                :aria-pressed="asset.id === selectedAsset?.id"
                @click="selectedAssetId = asset.id"
              >
                <img v-if="asset.image" :src="asset.image" alt="" />
                <span v-else class="asset-placeholder"><PictureOutlined aria-hidden="true" /></span>
                <span class="asset-card-label">
                  <strong>{{ asset.name }}</strong>
                  <span v-if="asset.historyId" class="asset-origin" title="已收录到历史资源">AI 生成</span>
                </span>
              </button>
            </div>
            <div v-else class="studio-empty"><PictureOutlined aria-hidden="true" />还没有{{ activeLabel }}，可添加项目素材。</div>
          </template>

          <template v-else>
            <div class="studio-row">
              <h2>本集分镜 <small>{{ episode.shots.length }} 镜</small></h2>
              <a-button size="small" @click="addShot"><PlusOutlined aria-hidden="true" /> 添加分镜</a-button>
            </div>
            <div v-if="episode.shots.length" class="shot-list">
              <button v-for="(shot, index) in episode.shots" :key="shot.id" type="button" class="shot-card" :aria-pressed="shot.id === selectedShot?.id" @click="selectShot(shot)">
                <img v-if="shot.image" :src="shot.image" alt="" />
                <span v-else class="asset-placeholder"><VideoCameraOutlined aria-hidden="true" /></span>
                <span><strong>{{ shot.name || shotLabel(index) }}</strong><small>{{ shot.description || '待填写分镜描述' }}</small></span>
              </button>
            </div>
            <div v-else class="studio-empty"><VideoCameraOutlined aria-hidden="true" />可从剧本拆分，或手动添加分镜。</div>
          </template>
        </div>
      </section>

      <section class="stage" aria-label="预览画面">
        <header class="stage-bar">
          <h2><PlaySquareOutlined aria-hidden="true" /> 画面预览</h2>
          <div class="stage-meta"><span>{{ previewRatio }}</span><span>本地模型</span><span>{{ styleLabel }}</span></div>
        </header>
        <div class="stage-display">
          <div class="stage-screen" :class="{ portrait: previewRatio === '9:16' }" :style="{ aspectRatio: previewRatio === '9:16' ? '9 / 16' : '16 / 9' }">
            <video v-if="playing" :key="selectedShot?.id" :src="dramaDemoVideo" :poster="previewImage" controls autoplay playsinline @ended="playing = false" />
            <img v-else-if="previewImage" :src="previewImage" :alt="previewName" />
            <div v-else class="stage-empty"><PlaySquareOutlined aria-hidden="true" /><p>暂无预览画面</p></div>
            <button v-if="!playing && activeTab === 'shots' && selectedShot?.video" type="button" class="play-shot" aria-label="播放示例视频" @click="playing = true"><CaretRightOutlined aria-hidden="true" /></button>
          </div>
        </div>
        <footer class="stage-footer">
          <button type="button" :disabled="episodeIndex === 0" @click="switchEpisode(episodeIndex - 1)"><LeftOutlined aria-hidden="true" /> 上一集</button>
          <span aria-live="polite">{{ episode.name }} <small> / {{ project.episodes.length }} 集</small></span>
          <button type="button" :disabled="episodeIndex === project.episodes.length - 1" @click="switchEpisode(episodeIndex + 1)">下一集 <RightOutlined aria-hidden="true" /></button>
        </footer>
      </section>

      <aside class="studio-panel inspector" aria-labelledby="drama-inspector-title">
        <template v-if="activeTab === 'script'">
          <h2 id="drama-inspector-title">剧本助手</h2>
          <div class="script-assistant-art"><FileTextOutlined aria-hidden="true" /></div>
          <label for="drama-brief">故事构思</label>
          <textarea id="drama-brief" v-model="brief" :maxlength="500" class="studio-textarea brief-area" placeholder="描述人物、地点和想要发生的故事。" />
          <div class="studio-row source-footer">
            <small>原型示例</small>
            <a-button type="primary" :disabled="!brief.trim()" @click="generateScript">生成示例剧本</a-button>
          </div>
        </template>

        <template v-else-if="isAssetTab">
          <h2 id="drama-inspector-title">{{ activeLabel }}详情</h2>
          <template v-if="selectedAsset">
            <label for="drama-asset-name">名称</label>
            <a-input id="drama-asset-name" v-model:value="selectedAsset.name" :maxlength="40" />
            <label for="drama-asset-description">描述</label>
            <textarea id="drama-asset-description" v-model="selectedAsset.description" :maxlength="1000" class="studio-textarea asset-description" placeholder="描述这个素材的外观、特点或用途。" />
            <div class="studio-actions inspector-actions">
              <a-button size="small" @click="openAssetDialog('history', selectedAsset)"><HistoryOutlined aria-hidden="true" /> 历史资源图替换</a-button>
              <a-button size="small" @click="imageFile.click()"><UploadOutlined aria-hidden="true" /> {{ selectedAsset.image ? '上传图片替换' : '上传参考图' }}</a-button>
              <a-button type="primary" size="small" @click="openAssetDialog('generate', selectedAsset)"><ThunderboltOutlined aria-hidden="true" /> AI 生成图片</a-button>
              <input ref="imageFile" type="file" accept="image/*" hidden @change="importImage" />
            </div>
            <a-button type="text" danger size="small" class="remove-button" @click="removeAsset"><DeleteOutlined aria-hidden="true" /> 移除{{ activeLabel }}</a-button>
          </template>
          <div v-else class="studio-empty"><PictureOutlined aria-hidden="true" />添加素材后可在这里编辑。</div>
        </template>

        <template v-else>
          <h2 id="drama-inspector-title">分镜详情</h2>
          <template v-if="selectedShot">
            <label for="drama-shot-name">分镜名称</label>
            <a-input id="drama-shot-name" v-model:value="selectedShot.name" :maxlength="40" @update:value="invalidateComposition" />
            <label for="drama-shot-description">分镜描述</label>
            <textarea id="drama-shot-description" v-model="selectedShot.description" class="studio-textarea shot-description" :maxlength="scriptLimit" placeholder="填写画面、镜头、动作与对白。" @input="invalidateShot" />
            <div class="shot-fields">
              <label>时长（秒）
                <select v-model.number="selectedShot.duration" @change="invalidateShot"><option v-for="length in shotLengths" :key="length" :value="length">{{ length }} 秒</option></select>
              </label>
              <label>比例
                <select v-model="selectedShot.ratio" @change="invalidateShot"><option value="16:9">16:9</option><option value="9:16">9:16</option></select>
              </label>
            </div>
            <fieldset v-if="episodeAssets.length" class="reference-field">
              <legend>参考图</legend>
              <div class="reference-grid">
                <label v-for="asset in episodeAssets" :key="asset.id" class="reference-card">
                  <img v-if="asset.image" :src="asset.image" alt="" />
                  <span><input type="checkbox" :checked="selectedShot.referenceIds?.includes(asset.id)" @change="toggleReference(asset.id, $event.target.checked)" />{{ asset.name }}</span>
                </label>
              </div>
            </fieldset>
            <div class="studio-row source-footer">
              <a-button type="text" danger size="small" @click="removeShot"><DeleteOutlined aria-hidden="true" /> 删除分镜</a-button>
              <a-button type="primary" :disabled="!selectedShot.description.trim()" @click="generateShotVideo">{{ selectedShot.video ? '重新生成示例视频' : '生成示例视频' }}</a-button>
            </div>
          </template>
          <div v-else class="studio-empty"><PlaySquareOutlined aria-hidden="true" />选中分镜后可设置时长、比例和参考图。</div>
        </template>
      </aside>
    </div>

    <section class="studio-panel timeline" aria-labelledby="drama-timeline-title" :inert="tourOpen || undefined">
      <div class="studio-row timeline-header">
        <h2 id="drama-timeline-title">分集列表 <small>{{ project.episodes.length }} 集</small></h2>
        <div class="studio-actions">
          <a-button size="small" @click="openTour"><QuestionCircleOutlined aria-hidden="true" /> 操作指引</a-button>
          <a-button size="small" @click="addEpisode"><PlusOutlined aria-hidden="true" /> 添加分集</a-button>
          <a-button size="small" :disabled="!episode.output" @click="openComposition">查看合成</a-button>
          <a-button type="primary" size="small" :disabled="!canCompose" @click="composeEpisode"><VideoCameraOutlined aria-hidden="true" /> 合成预览</a-button>
        </div>
      </div>
      <div ref="episodeList" class="episode-list" role="group" aria-label="分集列表">
        <button v-for="(item, index) in episodeCards" :key="item.id" type="button" class="episode-card" :aria-pressed="index === episodeIndex" @click="switchEpisode(index)">
          <img v-if="item.cover" :src="item.cover" alt="" loading="lazy" />
          <span v-else class="asset-placeholder"><VideoCameraOutlined aria-hidden="true" /></span>
          <span class="episode-caption"><strong>{{ item.name }}</strong><small>{{ item.status }}</small></span>
        </button>
      </div>
    </section>

    <DramaOnboarding :open="tourOpen" :steps="tourSteps" @close="closeTour" />

    <DramaAssetDialog
      v-model:open="assetDialogOpen"
      :mode="assetDialog.mode"
      :category-label="assetDialog.label"
      :asset="assetDialog.asset"
      :history="matchingAssetHistory"
      @generate="generateAsset"
      @replace="useHistoryImage"
    />

    <a-modal v-model:open="catalogOpen" :title="`添加${activeLabel}`" :footer="null" :width="620">
      <div class="catalog-grid">
        <button v-for="asset in exampleAssets" :key="asset.id" type="button" class="asset-card" :disabled="currentAssets.some(item => item.sourceId === asset.id)" @click="addAsset(asset)">
          <img v-if="asset.image" :src="asset.image" alt="" />
          <span v-else class="asset-placeholder"><PictureOutlined aria-hidden="true" /></span>
          <strong>{{ asset.name }}</strong>
        </button>
      </div>
      <a-button class="new-asset-button" @click="addAsset()"><PlusOutlined aria-hidden="true" /> 新建空白{{ activeLabel }}</a-button>
    </a-modal>

    <a-modal v-model:open="compositionOpen" title="分集合成预览 · 演示" :footer="null" :width="760">
      <div v-if="compositionShot" class="composition-view">
        <img v-if="compositionShot.image" :src="compositionShot.image" :alt="compositionShot.name" />
        <div class="studio-row composition-actions">
          <a-button size="small" :disabled="compositionIndex === 0" @click="compositionIndex -= 1">上一镜</a-button>
          <span>{{ compositionIndex + 1 }} / {{ episode.shots.length }} · {{ compositionShot.name }} · {{ compositionShot.duration }} 秒</span>
          <a-button size="small" :disabled="compositionIndex >= episode.shots.length - 1" @click="compositionIndex += 1">下一镜</a-button>
        </div>
        <div class="composition-play"><a-button size="small" @click="toggleCompositionPlayback">{{ compositionPlaying ? '暂停预览' : '播放预览' }}</a-button></div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import {
  ApartmentOutlined, AppstoreOutlined, CaretRightOutlined, DeleteOutlined, FileTextOutlined,
  HistoryOutlined, LeftOutlined, PictureOutlined, PlaySquareOutlined, PlusOutlined, QuestionCircleOutlined,
  RightOutlined, ThunderboltOutlined, UploadOutlined, UserOutlined, VideoCameraOutlined
} from '@ant-design/icons-vue'
import { message, Modal } from 'ant-design-vue'
import {
  createDramaEpisode, createDramaId, dramaAssetExamples, dramaDemoVideo, dramaPreviewImages, dramaStyles
} from '../data/dramaWorkspace'
import DramaAssetDialog from './DramaAssetDialog.vue'
import DramaOnboarding from './DramaOnboarding.vue'

const props = defineProps({
  project: { type: Object, required: true },
  showTourOnCreate: Boolean
})
const tabs = [
  { id: 'script', label: '剧本', icon: FileTextOutlined },
  { id: 'roles', label: '角色', icon: UserOutlined },
  { id: 'scenes', label: '场景', icon: PictureOutlined },
  { id: 'props', label: '道具', icon: AppstoreOutlined },
  { id: 'shots', label: '分镜', icon: ApartmentOutlined },
]
const scriptLimit = 5000
const shotLengths = [3, 4, 5, 6, 8, 10, 12, 15, 20, 30]
const activeTab = ref('script')
const selectedAssetId = ref('')
const selectedShotId = ref('')
const brief = ref('')
const scriptFile = ref(null)
const imageFile = ref(null)
const catalogOpen = ref(false)
const assetDialogOpen = ref(false)
const assetDialog = shallowRef({ mode: 'generate', label: '', asset: null })
const playing = ref(false)
const compositionOpen = ref(false)
const compositionIndex = ref(0)
const compositionPlaying = ref(false)
const episodeList = ref(null)
const tourOpen = ref(false)
const scriptTourTarget = ref(null)
const splitTourTarget = ref(null)
const tourTabs = ref(null)
const seenTourKey = 'dreamfactory-drama:onboarding-seen'
let tabBeforeTour = 'script'

const episodeIndex = computed(() => Math.max(0, props.project.episodes.findIndex(item => item.id === props.project.activeEpisodeId)))
const episode = computed(() => props.project.episodes[episodeIndex.value])
const activeLabel = computed(() => tabs.find(({ id }) => id === activeTab.value).label)
const isAssetTab = computed(() => Object.hasOwn(episode.value.assets, activeTab.value))
const currentAssets = computed(() => episode.value.assets[activeTab.value] || [])
const exampleAssets = computed(() => dramaAssetExamples[activeTab.value] || [])
const matchingAssetHistory = computed(() =>
  (props.project.assetHistory ?? []).filter(({ kind }) => kind === assetDialog.value.kind)
)
const episodeAssets = computed(() => Object.values(episode.value.assets).flat())
const selectedAsset = computed(() => currentAssets.value.find(item => item.id === selectedAssetId.value) || currentAssets.value[0])
const selectedShot = computed(() => episode.value.shots.find(item => item.id === selectedShotId.value) || episode.value.shots[0])
const styleLabel = computed(() => dramaStyles.find(({ id }) => id === props.project.style)?.label || props.project.style)
const previewRatio = computed(() => (activeTab.value === 'shots' && selectedShot.value?.ratio) || props.project.ratio)
const previewImage = computed(() => activeTab.value === 'shots' ? selectedShot.value?.image : selectedAsset.value?.image)
const previewName = computed(() => activeTab.value === 'shots' ? selectedShot.value?.name : selectedAsset.value?.name)
const canCompose = computed(() => episode.value.shots.length > 0 && episode.value.shots.every(({ video }) => video))
const compositionShot = computed(() => episode.value.shots[compositionIndex.value])
const episodeCards = computed(() => props.project.episodes.map((item) => {
  const { id, name, shots, output } = item
  const cover = shots.find(({ image }) => image)?.image
  const completeShots = shots.filter(({ video }) => video).length
  const status = output ? '已合成' : shots.length ? `${completeShots}/${shots.length} 镜已生成` : '待创作'
  return { id, name, cover, status }
}))

const tourSteps = computed(() => [
  {
    title: '准备故事剧本',
    description: '在左侧输入剧本，或导入 TXT / Markdown 文件。还没有剧本时，可以使用右侧的剧本助手生成示例。',
    targets: [scriptTourTarget.value]
  },
  {
    title: '拆分分镜',
    description: '剧本准备好后，点击「拆分分镜」，系统会按行创建分镜。各镜的时长和画面比例可在分镜详情中调整。',
    targets: [splitTourTarget.value]
  },
  {
    title: '准备角色、场景和道具',
    description: '在这三个标签中添加素材、上传参考图或使用 AI 生成。生成图会进入历史资源，可用来替换当前图片。',
    targets: Array.from(tourTabs.value?.querySelectorAll('#studio-tab-roles, #studio-tab-scenes, #studio-tab-props') ?? [])
  },
  {
    title: '预览分镜视频',
    description: '打开「分镜」，选择一镜并生成示例视频。本集各镜就绪后，可以在底部合成预览，也可以点击分集卡片切换到其他集。',
    targets: [tourTabs.value?.querySelector('#studio-tab-shots')]
  }
])

watch([activeTab, selectedAssetId, selectedShotId, episodeIndex], () => { playing.value = false })
watch([episodeIndex, episodeList], () => {
  const list = episodeList.value
  const card = list?.querySelector('[aria-pressed="true"]')
  if (!card) return
  const listBounds = list.getBoundingClientRect()
  const cardBounds = card.getBoundingClientRect()
  const offset = cardBounds.left < listBounds.left
    ? cardBounds.left - listBounds.left - 2
    : Math.max(0, cardBounds.right - listBounds.right + 2)
  if (offset) list.scrollBy({ left: offset, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}, { flush: 'post' })
watch([compositionOpen, compositionPlaying, compositionIndex], ([open, previewPlaying, index], _, onCleanup) => {
  if (!open || !previewPlaying || !compositionShot.value) return
  const timer = setTimeout(() => {
    if (index < episode.value.shots.length - 1) compositionIndex.value += 1
    else compositionPlaying.value = false
  }, compositionShot.value.duration * 1000)
  onCleanup(() => clearTimeout(timer))
})

onMounted(() => {
  if (!props.showTourOnCreate) return
  try {
    if (localStorage.getItem(seenTourKey)) return
  } catch { /* A blocked storage setting still allows the guide. */ }
  openTour()
})

function openTour() {
  tabBeforeTour = activeTab.value
  activeTab.value = 'script'
  tourOpen.value = true
  try {
    localStorage.setItem(seenTourKey, '1')
  } catch { /* The guide remains available when storage is blocked. */ }
}

function closeTour() {
  tourOpen.value = false
  activeTab.value = tabBeforeTour
}

function navigateTabs(event, tabId) {
  const direction = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: tabs.length - 1 }
  if (!Object.hasOwn(direction, event.key)) return
  event.preventDefault()
  const currentIndex = tabs.findIndex(({ id }) => id === tabId)
  const index = event.key.startsWith('Arrow') ? (currentIndex + direction[event.key] + tabs.length) % tabs.length : direction[event.key]
  activeTab.value = tabs[index].id
  document.getElementById(`studio-tab-${activeTab.value}`)?.focus()
}

function switchEpisode(index) {
  if (index === episodeIndex.value) return
  props.project.activeEpisodeId = props.project.episodes[index].id
  selectedAssetId.value = ''
  selectedShotId.value = ''
  brief.value = ''
}

function addEpisode() {
  props.project.episodes.push(createDramaEpisode(props.project.episodes.length + 1))
  switchEpisode(props.project.episodes.length - 1)
  activeTab.value = 'script'
}

async function importScript(event) {
  const file = event.target.files[0]
  const target = episode.value
  event.target.value = ''
  if (!file) return
  if (!/\.(?:txt|md)$/i.test(file.name) || file.size > scriptLimit * 4) {
    message.error('请选择不超过 5,000 字的 TXT 或 Markdown 剧本。')
    return
  }
  try {
    const content = await file.text()
    if (!content.trim() || content.length > scriptLimit) {
      message.error('剧本须包含正文且不超过 5,000 字。')
      return
    }
    replaceScript(content, target)
  } catch {
    message.error('无法读取剧本，请重新选择文件。')
  }
}

function replaceScript(content, target = episode.value) {
  if (!target.script.trim()) {
    target.script = content
    return
  }
  Modal.confirm({ title: '替换当前剧本？', okText: '替换', cancelText: '保留', onOk: () => { target.script = content } })
}

function generateScript() {
  replaceScript([
    `开场｜建立场景。${brief.value.trim()}`,
    '发展｜镜头缓慢推近。人物发现一件意料之外的物品，并邀请同伴查看。',
    '收束｜转至人物近景。两人交换目光，简短对白后镜头拉远。',
  ].join('\n'))
}

function loadExample() {
  episode.value.script = [
    '林荫小径｜阳光落在空荡的小径。主人公拾起一封写给十年后自己的信。',
    '打开信封｜镜头推近泛黄的信纸。她念出第一句，笑着抬头望向远处。',
    '再次出发｜同伴走到她身边，两人沿着小径继续向前。镜头拉远。',
  ].join('\n')
  for (const category of ['roles', 'scenes', 'props']) {
    episode.value.assets[category] = dramaAssetExamples[category].slice(0, 2).map(asset => makeAsset(asset))
  }
  episode.value.shots = episode.value.script.split('\n').map((line, index) => ({
    ...makeShot(index, line),
    image: previewImageAt(index),
    video: true,
    referenceIds: episodeAssets.value.slice(0, 3).map(({ id }) => id),
  }))
  selectShot(episode.value.shots[0])
}

function shotLabel(index) {
  return `分镜 ${String(index + 1).padStart(2, '0')}`
}

function makeShot(index, description = '') {
  return {
    id: createDramaId('shot'), name: shotLabel(index), description,
    duration: 8, ratio: props.project.ratio, image: '', video: false, referenceIds: [],
  }
}

function splitScript() {
  const target = episode.value
  const lines = target.script.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const apply = () => {
    target.shots = lines.map((line, index) => makeShot(index, line))
    target.output = false
    selectShot(target.shots[0])
  }
  if (target.shots.length) {
    Modal.confirm({ title: '重新拆分并替换现有分镜？', okText: '替换分镜', cancelText: '保留分镜', onOk: apply })
  } else {
    apply()
  }
}

function addShot() {
  const shot = makeShot(episode.value.shots.length)
  episode.value.shots.push(shot)
  invalidateComposition()
  selectShot(shot)
}

function selectShot(shot) {
  selectedShotId.value = shot.id
  activeTab.value = 'shots'
}

function removeShot() {
  const target = episode.value
  const id = selectedShot.value.id
  Modal.confirm({ title: '删除当前分镜？', okText: '删除', okType: 'danger', cancelText: '取消', onOk: () => {
    target.shots = target.shots.filter(shot => shot.id !== id)
    target.output = false
    selectedShotId.value = ''
  } })
}

function makeAsset(source) {
  return {
    id: createDramaId('asset'), name: source?.name || `新${activeLabel.value}`,
    image: source?.image || '', description: source?.description || '', sourceId: source?.id,
  }
}

function addAsset(source) {
  const asset = makeAsset(source)
  currentAssets.value.push(asset)
  selectedAssetId.value = asset.id
  catalogOpen.value = false
}

function removeAsset() {
  const target = episode.value
  const category = activeTab.value
  const id = selectedAsset.value.id
  Modal.confirm({ title: `移除当前${activeLabel.value}？`, okText: '移除', okType: 'danger', cancelText: '取消', onOk: () => {
    target.assets[category] = target.assets[category].filter(asset => asset.id !== id)
    for (const shot of target.shots) {
      if (!shot.referenceIds?.includes(id)) continue
      shot.referenceIds = shot.referenceIds.filter(referenceId => referenceId !== id)
      shot.video = false
    }
    target.output = false
    selectedAssetId.value = ''
  } })
}

function openAssetDialog(mode, asset = null) {
  assetDialog.value = { mode, asset, kind: activeTab.value, label: activeLabel.value, target: episode.value }
  assetDialogOpen.value = true
}

function generateAsset({ name, prompt }) {
  const { asset, kind, target } = assetDialog.value
  const examples = dramaAssetExamples[kind]
  const index = matchingAssetHistory.value.length % examples.length
  const entry = {
    id: createDramaId('asset-history'), kind, name, prompt,
    image: examples[index].image, createdAt: new Date().toISOString()
  }
  if (!props.project.assetHistory) props.project.assetHistory = []
  props.project.assetHistory.unshift(entry)

  if (asset) {
    replaceAssetImage(target, asset, entry.image, entry.id)
  } else {
    const generatedAsset = { ...makeAsset({ name, description: prompt, image: entry.image }), historyId: entry.id }
    target.assets[kind].push(generatedAsset)
    selectedAssetId.value = generatedAsset.id
  }

  assetDialogOpen.value = false
  message.success('已应用图片并加入历史资源')
}

function useHistoryImage(entry) {
  const { asset, target } = assetDialog.value
  replaceAssetImage(target, asset, entry.image, entry.id)
  assetDialogOpen.value = false
  message.success('已使用历史资源图替换')
}

function replaceAssetImage(target, asset, image, historyId) {
  if (asset.image !== image) {
    asset.image = image
    for (const shot of target.shots) {
      if (!shot.referenceIds?.includes(asset.id)) continue
      shot.video = false
      shot.image = ''
      target.output = false
    }
  }
  asset.historyId = historyId
}

async function importImage(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  if (!file.type.startsWith('image/') || file.size > 15 * 1024 * 1024) {
    message.error('请选择不超过 15 MB 的图片。')
    return
  }
  const target = episode.value
  const asset = selectedAsset.value
  const source = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = source
    await image.decode()
    const scale = Math.min(1, 640 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    if (Object.values(target.assets).some(items => items.includes(asset))) {
      replaceAssetImage(target, asset, canvas.toDataURL('image/webp', .82))
      message.success('参考图已更新')
    }
  } catch {
    message.error('无法读取这张图片，请换一张试试。')
  } finally {
    URL.revokeObjectURL(source)
  }
}

function toggleReference(id, enabled) {
  const current = selectedShot.value.referenceIds || []
  selectedShot.value.referenceIds = enabled ? [...current, id] : current.filter(item => item !== id)
  invalidateShot()
}

function invalidateShot() {
  selectedShot.value.video = false
  playing.value = false
  invalidateComposition()
}

function invalidateComposition() {
  episode.value.output = false
}

function previewImageAt(index) {
  return dramaPreviewImages[index % dramaPreviewImages.length] || ''
}

function generateShotVideo() {
  const shot = selectedShot.value
  const reference = episodeAssets.value.find(asset => asset.image && shot.referenceIds?.includes(asset.id))
  shot.image = reference?.image || previewImageAt(episode.value.shots.indexOf(shot))
  shot.video = true
  playing.value = false
  invalidateComposition()
  message.success('示例视频已就绪')
}

function composeEpisode() {
  if (!canCompose.value) return
  episode.value.output = true
  openComposition()
}

function openComposition() {
  compositionIndex.value = 0
  compositionPlaying.value = false
  compositionOpen.value = true
}

function toggleCompositionPlayback() {
  if (!compositionPlaying.value && compositionIndex.value === episode.value.shots.length - 1) compositionIndex.value = 0
  compositionPlaying.value = !compositionPlaying.value
}
</script>

<style scoped>
.drama-workspace { display: grid; gap: 16px; }
.studio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.03fr) minmax(0, 1.32fr) minmax(0, 1fr);
  gap: 14px;
  min-width: 0;
}
.studio-panel, .stage {
  min-width: 0;
  border: 1px solid #e8e5f1;
  border-radius: 14px;
  background: #fff;
}
.source-panel, .inspector, .stage {
  display: flex;
  flex-direction: column;
  height: clamp(535px, 63vh, 675px);
  min-height: 0;
}
.studio-panel h2, .stage h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 680;
  line-height: 1.4;
}
.studio-panel label, .reference-field legend { font-size: 13px; font-weight: 650; }
.studio-panel small { color: #716a84; font-size: 11px; font-weight: 400; }
.studio-panel h2 small { margin-left: 5px; }
.studio-panel :deep(.ant-btn) { border-radius: 7px; }
.studio-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  padding: 11px 10px;
  border-bottom: 1px solid #f0edf7;
}
.studio-tabs button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 1 0 auto;
  gap: 4px;
  padding: 7px 5px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #635975;
  font-size: 12px;
  line-height: 1.25;
  cursor: pointer;
}
.studio-tabs button[aria-selected='true'] { color: #5336bd; background: #eee8ff; font-weight: 700; }
.studio-tabs button:hover { color: #5439bd; background: #f4efff; }
.studio-tabs button:focus-visible, .asset-card:focus-visible, .shot-card:focus-visible, .episode-card:focus-visible {
  outline: 2px solid #6647e7;
  outline-offset: 2px;
}
.source-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 11px;
  min-height: 0;
  padding: 13px;
  overflow: auto;
}
.studio-row, .studio-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.studio-row { justify-content: space-between; }
.quiet-link {
  padding: 3px 0;
  border: 0;
  background: transparent;
  color: #6443d2;
  font-size: 12px;
  cursor: pointer;
}
.quiet-link:hover, .quiet-link:focus-visible { text-decoration: underline; }
.studio-textarea, .shot-fields select {
  width: 100%;
  border: 1px solid #e6e0f0;
  border-radius: 8px;
  background: #fcfbfe;
  color: #312945;
  line-height: 1.65;
}
.studio-textarea { min-height: 100px; padding: 10px 11px; resize: vertical; }
.studio-textarea::placeholder { color: #756c8a; }
.studio-textarea:focus, .shot-fields select:focus { outline: 2px solid #8f73ed; outline-offset: 1px; }
.script-area { flex: 1; min-height: 255px; font-size: 13px; }
.source-footer { margin-top: auto; }
.split-tour-target { display: inline-flex; }
.studio-empty {
  display: grid;
  flex: 1;
  align-content: center;
  gap: 9px;
  padding: 16px;
  border: 1px dashed #e5ddf6;
  border-radius: 10px;
  background: #fbf9ff;
  color: #726981;
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
}
.studio-empty :deep(.anticon) { color: #9477e3; font-size: 22px; }
.asset-grid, .catalog-grid, .reference-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.catalog-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr)); }
.asset-card, .shot-card, .episode-card {
  display: grid;
  min-width: 0;
  gap: 7px;
  padding: 6px;
  border: 1px solid #eae5f3;
  border-radius: 9px;
  background: #faf8fd;
  color: #3c3451;
  cursor: pointer;
  text-align: left;
}
.asset-card[aria-pressed='true'], .shot-card[aria-pressed='true'], .episode-card[aria-pressed='true'] {
  border-color: #8b66ef;
  background: #f1ebff;
}
.asset-card:hover, .shot-card:hover, .episode-card:hover { border-color: #ad94eb; }
.asset-card:disabled { opacity: .55; cursor: default; }
.asset-card img, .shot-card img, .episode-card img, .asset-placeholder, .reference-card img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  border-radius: 6px;
  background: #ece6f7;
  object-fit: cover;
}
.asset-placeholder { display: grid; place-items: center; color: #8266c6; font-size: 18px; }
.asset-card strong { padding: 0 3px; overflow: hidden; font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.asset-card-label { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 4px; }
.asset-origin {
  flex: none;
  padding: 1px 5px;
  border-radius: 4px;
  background: #eee7ff;
  color: #6041b9;
  font-size: 10px;
}
.new-asset-button { margin-top: 12px; }
.shot-list { display: grid; gap: 7px; }
.shot-card { grid-template-columns: 72px minmax(0, 1fr); align-items: center; }
.shot-card strong { display: block; margin-bottom: 2px; font-size: 12px; overflow-wrap: anywhere; }
.shot-card small { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
.stage { overflow: hidden; background: #171522; border-color: #241e31; color: #f0edfa; }
.stage-bar, .stage-footer { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 7px; padding: 13px; }
.stage-bar h2 { font-size: 13px; white-space: nowrap; }
.stage-bar h2 :deep(.anticon) { margin-right: 3px; color: #ae99fa; }
.stage-meta { display: flex; flex-wrap: wrap; gap: 4px; }
.stage-meta span {
  max-width: 130px;
  overflow: hidden;
  padding: 3px 7px;
  border: 1px solid #413653;
  border-radius: 5px;
  background: #272137;
  color: #dfd7f1;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stage-display {
  display: grid;
  flex: 1;
  min-height: 0;
  padding: 8px 13px;
  place-items: center;
  background: radial-gradient(ellipse at center, #2b2240, #171522 70%);
}
.stage-screen {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  max-height: 100%;
  overflow: hidden;
  border: 1px solid #403451;
  border-radius: 10px;
  background: #110f1a;
}
.stage-screen.portrait { width: min(100%, 185px); }
.stage-screen img, .stage-screen video { position: absolute; width: 100%; height: 100%; object-fit: contain; }
.stage-empty { display: grid; justify-items: center; gap: 7px; color: #afa5c2; font-size: 12px; }
.stage-empty p { margin: 0; }
.stage-empty :deep(.anticon) { font-size: 28px; color: #8a75b0; }
.play-shot {
  z-index: 1;
  display: grid;
  width: 49px;
  height: 49px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: #ffffffed;
  color: #5c3db4;
  font-size: 24px;
  cursor: pointer;
}
.stage-footer { font-size: 12px; flex-wrap: nowrap; }
.stage-footer > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.stage-footer small { color: #b1a7c6; }
.stage-footer button {
  flex: none;
  padding: 5px 8px;
  border: 1px solid #56486b;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.stage-footer button:disabled { opacity: .48; cursor: default; }
.inspector { gap: 9px; padding: 13px; overflow: auto; }
.inspector h2 { margin-bottom: 2px; }
.script-assistant-art {
  display: grid;
  flex: 1;
  min-height: 72px;
  place-items: center;
  border: 1px solid #f0e9fa;
  border-radius: 10px;
  background: radial-gradient(ellipse at center, #efe6ff, #fcfbfe 70%);
  color: #8c6bd7;
  font-size: 28px;
}
.brief-area { min-height: 125px; }
.asset-description, .shot-description { min-height: 105px; }
.inspector-actions { margin-top: 3px; }
.remove-button { align-self: flex-start; margin-top: auto; }
.shot-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.shot-fields label { display: grid; gap: 4px; }
.shot-fields select { min-height: 32px; padding-inline: 7px; font-size: 12px; }
.reference-field { min-width: 0; border: 0; margin: 3px 0 0; padding: 0; }
.reference-field legend { margin-bottom: 5px; }
.reference-card {
  min-width: 0;
  display: grid;
  gap: 2px;
  overflow: hidden;
  border: 1px solid #ede8f5;
  border-radius: 7px;
  padding: 3px;
  background: #fbf9ff;
}
.reference-card img { aspect-ratio: 16 / 7; }
.reference-card span { display: flex; align-items: center; gap: 4px; padding: 2px; font-size: 11px; overflow-wrap: anywhere; }
.reference-card input { flex: none; accent-color: #795be2; }
.timeline { padding: 12px 13px; }
.timeline-header { margin-bottom: 10px; }
.episode-list { display: flex; gap: 8px; overflow-x: auto; padding: 3px; }
.episode-card {
  flex: 0 0 122px;
  transition: border-color .2s ease, background-color .2s ease, box-shadow .2s ease;
}
.episode-card[aria-pressed='true'] { box-shadow: 0 0 0 1px #8b66ef; }
.episode-card img, .episode-card .asset-placeholder { aspect-ratio: 16 / 8; }
.episode-caption { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 2px 5px; }
.episode-caption strong { min-width: 0; overflow-wrap: anywhere; font-size: 12px; }
.episode-caption small { font-size: 10px; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) {
  .episode-card { transition: none; }
}
.composition-view > img { display: block; width: 100%; max-height: 55vh; border-radius: 8px; background: #171522; object-fit: contain; }
.composition-actions { margin-top: 12px; }
.composition-actions span { overflow-wrap: anywhere; }
.composition-play { margin-top: 8px; text-align: center; }
@media (max-width: 1120px) {
  .studio-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .inspector { grid-column: 1 / -1; height: auto; min-height: 290px; }
  .reference-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 120px), 1fr)); }
}
@media (max-width: 720px) {
  .studio-grid { grid-template-columns: minmax(0, 1fr); }
  .stage { height: 360px; }
  .source-panel { height: auto; min-height: 350px; }
  .script-area { min-height: 200px; }
  .source-content { max-height: 550px; }
}
</style>
