<template>
  <main class="asset-page video-scene">
    <PageHeader title="AI 视频场景" desc="组合图片、角色与提示词，保存为可重复使用的视频场景。">
      <template #actions>
        <a-button v-if="activeTab === 'list' || draft.id" @click="startNewScene">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          新建场景
        </a-button>
      </template>
    </PageHeader>

    <a-tabs :active-key="activeTab" class="scene-tabs" :animated="false" @change="selectTab">
      <a-tab-pane key="custom">
        <template #tab><FormOutlined aria-hidden="true" />自定义场景</template>

        <ol class="asset-panel scene-steps" aria-label="场景配置步骤">
          <li v-for="(step, index) in steps" :key="step.kind">
            <button
              type="button"
              class="scene-step"
              :class="{ 'step-active': activeStep === index, 'step-done': availableSelections[step.kind].length }"
              :aria-current="activeStep === index ? 'step' : undefined"
              @click="openStep(index)"
            >
              <span class="step-number" aria-hidden="true">
                <CheckOutlined v-if="activeStep !== index && availableSelections[step.kind].length" />
                <template v-else>{{ index + 1 }}</template>
              </span>
              <span class="step-copy">
                <strong>{{ step.title }}</strong>
                <small>已选 {{ availableSelections[step.kind].length }} {{ step.unit }}</small>
              </span>
            </button>
          </li>
        </ol>

        <div class="scene-editor-grid">
          <SceneAssetPicker
            :key="currentStep.kind"
            :kind="currentStep.kind"
            :items="availableAssets[currentStep.kind]"
            :selected-ids="availableSelections[currentStep.kind].map(({ id }) => id)"
            @toggle="toggleItem(currentStep.kind, $event)"
            @select-page="selectItems(currentStep.kind, $event)"
            @clear="clearStep(currentStep.kind)"
            @refresh="refreshStep(currentStep.kind)"
            @previous="openStep(activeStep - 1, true)"
            @next="nextStep"
            @add-prompt="showPromptEditor()"
            @edit-prompt="showPromptEditor"
          />

          <aside class="asset-panel scene-summary" aria-labelledby="current-scene-heading">
            <div class="summary-header">
              <h2 id="current-scene-heading">当前场景</h2>
              <span class="summary-state">{{ draft.id ? '编辑中' : '新建' }}</span>
            </div>

            <div class="scene-name-field">
              <label for="video-scene-name">场景名称 <span aria-hidden="true">*</span></label>
              <a-input
                id="video-scene-name"
                v-model:value="draft.name"
                placeholder="例如：新品发布主场景"
                :maxlength="50"
                :status="nameError ? 'error' : undefined"
                :aria-invalid="Boolean(nameError)"
                :aria-describedby="nameError ? 'video-scene-name-error' : undefined"
                required
                @update:value="nameError = ''"
              />
              <p v-if="nameError" id="video-scene-name-error" class="scene-field-error" role="alert">{{ nameError }}</p>
            </div>

            <div class="scene-config-fields">
              <div>
                <label for="video-scene-size">视频尺寸</label>
                <a-select id="video-scene-size" v-model:value="draft.size" :options="sizeOptions" aria-describedby="video-scene-size-hint" />
                <span id="video-scene-size-hint" class="scene-config-hint">{{ sizeHint }}</span>
              </div>
              <div>
                <label for="video-scene-duration">时长（秒）</label>
                <a-input-number
                  id="video-scene-duration"
                  v-model:value="draft.duration"
                  :min="5"
                  :max="60"
                  :step="1"
                  :precision="0"
                  aria-describedby="video-scene-duration-hint"
                />
                <span id="video-scene-duration-hint" class="scene-config-hint">5–60 秒</span>
              </div>
              <div>
                <label for="video-scene-knowledge">知识库组</label>
                <a-select
                  id="video-scene-knowledge"
                  v-model:value="draft.knowledgeId"
                  :options="knowledgeOptions"
                  placeholder="选择知识库组"
                  :dropdown-match-select-width="false"
                  allow-clear
                />
              </div>
              <div>
                <label for="video-scene-status">保存状态</label>
                <a-select id="video-scene-status" v-model:value="draft.status" :options="statusOptions" />
              </div>
            </div>

            <div class="summary-metrics">
              <div v-for="step in steps" :key="step.kind" class="summary-metric">
                <span class="metric-icon"><component :is="step.icon" aria-hidden="true" /></span>
                <div class="metric-data">
                  <div><span>{{ step.label }}</span><span><strong>{{ availableSelections[step.kind].length }}</strong> {{ step.unit }}</span></div>
                  <div class="metric-track" aria-hidden="true"><span :style="{ width: barWidth(step.kind) }"></span></div>
                </div>
              </div>
            </div>

            <div class="summary-total">
              <div><strong>已选素材</strong><span>{{ completedSteps }} / 3 类已选择</span></div>
              <span><strong>{{ totalSelections }}</strong> 项</span>
            </div>

            <div v-if="totalSelections" class="summary-details">
              <h3>已选明细</h3>
              <div v-for="step in steps" :key="step.kind" class="summary-detail">
                <template v-if="availableSelections[step.kind].length">
                  <span>{{ step.label }} · {{ availableSelections[step.kind].length }} {{ step.unit }}</span>
                  <div class="summary-chips">
                    <button
                      v-for="item in availableSelections[step.kind]"
                      :key="item.id"
                      type="button"
                      :title="'移除 ' + item.title"
                      :aria-label="'移除 ' + item.title"
                      @click="toggleItem(step.kind, item.id)"
                    >{{ item.title }} <CloseOutlined aria-hidden="true" /></button>
                  </div>
                </template>
              </div>
            </div>
            <p v-else class="summary-note">分别选择图片、角色与提示词，至少各 1 项。</p>

            <div class="summary-actions">
              <a-button type="primary" block @click="saveScene">
                <template #icon><SaveOutlined aria-hidden="true" /></template>
                {{ draft.id ? '保存修改' : '保存到场景列表' }}
              </a-button>
              <a-button block :disabled="!hasAnySelection" @click="clearSelections">清空当前选择</a-button>
            </div>
          </aside>
        </div>
      </a-tab-pane>

      <a-tab-pane key="list">
        <template #tab><FolderOpenOutlined aria-hidden="true" />场景列表 <span class="scene-tab-count">{{ savedVideoScenes.length }}</span></template>
        <VideoSceneList
          :scenes="savedVideoScenes"
          @edit="editScene"
          @duplicate="duplicateScene"
          @remove="removeScene"
          @use="useScene"
          @create="startNewScene"
        />
      </a-tab-pane>
    </a-tabs>

    <a-modal
      v-model:open="promptEditorOpen"
      :title="promptForm.id ? '编辑提示词' : '粘贴提示词'"
      ok-text="保存提示词"
      cancel-text="取消"
      :ok-button-props="{ disabled: !promptForm.body.trim() }"
      @ok="saveInlinePrompt"
    >
      <div class="scene-prompt-form">
        <label for="inline-scene-prompt-title">提示词名称</label>
        <a-input id="inline-scene-prompt-title" v-model:value="promptForm.title" :maxlength="50" placeholder="例如：新品开场口播" />
        <label for="inline-scene-prompt-body">提示词内容</label>
        <a-textarea id="inline-scene-prompt-body" v-model:value="promptForm.body" :rows="7" :maxlength="55000" placeholder="输入或粘贴视频提示词" />
      </div>
    </a-modal>
  </main>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  CheckOutlined,
  CloseOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  FormOutlined,
  PictureOutlined,
  PlusOutlined,
  SaveOutlined,
  UserOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import SceneAssetPicker from '../components/SceneAssetPicker.vue'
import VideoSceneList from '../components/VideoSceneList.vue'
import {
  assetKnowledgeGroups,
  assetMaterials,
  createAssetId,
  customAssetRoles,
  publicAssetRoles,
  readSavedAsset,
  useAssetFileUrls
} from '../data/assetStore'
import { promptTemplates, scenePresets } from '../data/mock'
import { builtInPromptTemplates, promptCategories } from '../data/promptCatalog'
import { savedPromptRecords, savedPromptTemplates } from '../data/promptWorkspace'
import { savedVideoScenes, sceneTimestamp } from '../data/sceneWorkspace'

const route = useRoute()
const router = useRouter()
const draftKey = 'dreamfactory_scene_editor'
const steps = [
  { kind: 'images', field: 'imageIds', title: '选择图片', label: '图片', unit: '张', icon: PictureOutlined },
  { kind: 'roles', field: 'roleIds', title: '选择角色', label: '角色', unit: '个', icon: UserOutlined },
  { kind: 'prompts', field: 'promptIds', title: '选择提示词', label: '提示词', unit: '条', icon: FileTextOutlined }
]
const fieldsByKind = Object.fromEntries(steps.map(({ kind, field }) => [kind, field]))
const sizeOptions = [
  { value: '9:16', label: '9:16 竖屏', resolution: '1080 × 1920' },
  { value: '16:9', label: '16:9 横屏', resolution: '1920 × 1080' },
  { value: '1:1', label: '1:1 方形', resolution: '1080 × 1080' }
]
const statusOptions = [{ value: 'active', label: '已启用' }, { value: 'draft', label: '草稿' }]

function readSession(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key))
  } catch {
    return null
  }
}

function rememberSession(key, value) {
  try {
    if (value == null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // The current scene stays editable when browser storage is unavailable.
  }
}

function copyDraft(record = {}) {
  return {
    id: record.id,
    name: record.name || '',
    imageIds: [...(record.imageIds || [])],
    roleIds: [...(record.roleIds || [])],
    promptIds: [...(record.promptIds || [])],
    customPrompts: (record.customPrompts || []).map((entry) => ({ ...entry })),
    size: record.size || '9:16',
    duration: record.duration ?? 30,
    knowledgeId: record.knowledgeId,
    keywords: [...(record.keywords || [])],
    status: record.status || 'active'
  }
}

function previousSceneDraft() {
  const legacy = readSession('dreamfactory_scene')
  if (!legacy || legacy.id || !Array.isArray(legacy.sceneIds)) return undefined
  const legacyPrompt = legacy.prompt?.trim()
  const inline = legacyPrompt ? { id: 'legacy-scene-prompt', title: '已有场景提示词', body: legacyPrompt, category: 'custom' } : null
  return {
    ...legacy,
    imageIds: [...legacy.sceneIds.map((id) => 'preset-' + id), ...(legacy.materialIds || [])],
    roleIds: legacy.roleId ? [String(legacy.roleId)] : [],
    promptIds: inline ? [inline.id] : [],
    customPrompts: inline ? [inline] : []
  }
}

const rememberedDraft = readSession(draftKey)
const initialDraft = rememberedDraft?.draft || previousSceneDraft()
const originalScene = savedVideoScenes.value.find(({ id }) => id === initialDraft?.id)
const draft = ref(copyDraft({ ...initialDraft, id: originalScene?.id }))
const baseline = ref(JSON.stringify(copyDraft(originalScene)))
const activeTab = ref('custom')
const activeStep = ref(Math.max(0, Math.min(steps.length - 1, Number(rememberedDraft?.step) || 0)))
const currentStep = computed(() => steps[activeStep.value])
const sizeHint = computed(() => sizeOptions.find(({ value }) => value === draft.value.size)?.resolution)
const nameError = ref('')
const dirty = computed(() => JSON.stringify(draft.value) !== baseline.value)
const knowledgeOptions = computed(() => assetKnowledgeGroups.value.map(({ id, name }) => ({ value: id, label: name })))
const promptEditorOpen = ref(false)
const promptForm = reactive({ id: '', title: '', body: '' })

watch([draft, activeStep], () => {
  rememberSession(draftKey, dirty.value ? { draft: draft.value, step: activeStep.value } : null)
}, { deep: true })

const imageAssets = computed(() => assetMaterials.value.filter(({ type }) => type === 'image'))
const roleAssets = computed(() => [...publicAssetRoles, ...customAssetRoles.value])
const fileImages = useAssetFileUrls(imageAssets)
const fileRoles = useAssetFileUrls(roleAssets)

const presetPromptInfo = new Map(promptTemplates.map((entry) => [entry.title, entry]))
const promptKindLabels = new Map(promptCategories.map(({ id, label }) => [id, label]))
const promptSourceAssets = computed(() => [
  ...draft.value.customPrompts.map((entry) => ({ ...entry, editable: true })),
  ...savedPromptRecords.value,
  ...builtInPromptTemplates,
  ...savedPromptTemplates.value
])

const availableAssets = computed(() => ({
  images: [
    ...imageAssets.value.map((item) => ({
      id: item.id,
      title: item.name,
      category: item.category === '场景' ? '场景图' : item.category || '未分类',
      image: fileImages.value[item.blobId] || item.src,
      meta: item.format
    })),
    ...scenePresets.map(({ id, name, cover, emoji }) => ({
      id: 'preset-' + id,
      title: name,
      category: '场景图',
      background: cover,
      emoji,
      meta: '示例场景'
    }))
  ],
  roles: roleAssets.value.map((item) => ({
    id: item.id,
    title: item.name,
    category: item.type,
    image: fileRoles.value[item.blobId] || item.image,
    background: item.bg,
    emoji: item.emoji
  })),
  prompts: promptSourceAssets.value.map((item) => ({
    id: item.id,
    title: item.title,
    category: presetPromptInfo.get(item.title)?.cat || promptKindLabels.get(item.category) || '自定义',
    description: item.description || item.body,
    editable: item.editable
  }))
}))

const availableSelections = computed(() => Object.fromEntries(steps.map(({ kind, field }) => {
  const items = new Map(availableAssets.value[kind].map((item) => [item.id, item]))
  return [kind, draft.value[field].map((id) => items.get(id)).filter(Boolean)]
})))
const totalSelections = computed(() => steps.reduce((total, { kind }) => total + availableSelections.value[kind].length, 0))
const hasAnySelection = computed(() => steps.some(({ field }) => draft.value[field].length))
const completedSteps = computed(() => steps.filter(({ kind }) => availableSelections.value[kind].length).length)

function barWidth(kind) {
  const maximum = Math.max(1, ...steps.map((step) => availableSelections.value[step.kind].length))
  return availableSelections.value[kind].length / maximum * 100 + '%'
}

function openStep(index, reveal = false) {
  if (!steps[index]) return
  activeStep.value = index
  if (reveal && window.matchMedia('(max-width: 900px)').matches) {
    nextTick(() => document.getElementById('scene-picker-' + steps[index].kind + '-title')?.scrollIntoView({ block: 'start' }))
  }
}

function toggleItem(kind, id) {
  const field = fieldsByKind[kind]
  const selections = draft.value[field]
  draft.value[field] = selections.includes(id) ? selections.filter((item) => item !== id) : [...selections, id]
}

function selectItems(kind, ids) {
  const field = fieldsByKind[kind]
  draft.value[field] = [...new Set([...draft.value[field], ...ids])]
}

function clearStep(kind) {
  draft.value[fieldsByKind[kind]] = []
}

function clearSelections() {
  Modal.confirm({
    title: '清空当前选择？',
    content: '图片、角色和提示词会从当前配置中移除。',
    okText: '清空选择',
    cancelText: '取消',
    onOk: () => steps.forEach(({ kind }) => clearStep(kind))
  })
}

function refreshStep(kind) {
  const sources = {
    images: [[assetMaterials, 'materials']],
    roles: [[customAssetRoles, 'roles']],
    prompts: [[savedPromptRecords, 'prompt-records'], [savedPromptTemplates, 'prompt-templates']]
  }
  for (const [state, key] of sources[kind]) {
    const latest = readSavedAsset(key, state.value)
    if (Array.isArray(latest)) state.value = latest
  }
  message.success('素材列表已刷新')
}

function nextStep() {
  if (!availableSelections.value[currentStep.value.kind].length) {
    message.warning('请至少选择一' + currentStep.value.unit + currentStep.value.label)
    return
  }
  if (activeStep.value < steps.length - 1) openStep(activeStep.value + 1, true)
  else saveScene()
}

function showPromptEditor(id) {
  const item = draft.value.customPrompts.find((entry) => entry.id === id)
  Object.assign(promptForm, { id: item?.id || '', title: item?.title || '', body: item?.body || '' })
  promptEditorOpen.value = true
}

function addInlinePrompt(entry) {
  const id = entry.id || createAssetId('scene-prompt')
  const prompt = { ...entry, id, category: 'custom' }
  const index = draft.value.customPrompts.findIndex((item) => item.id === id)
  if (index === -1) draft.value.customPrompts.push(prompt)
  else draft.value.customPrompts.splice(index, 1, prompt)
  selectItems('prompts', [id])
}

function saveInlinePrompt() {
  const body = promptForm.body.trim()
  if (!body) return
  addInlinePrompt({ id: promptForm.id, title: promptForm.title.trim() || body.split('\n')[0].slice(0, 30), body })
  promptEditorOpen.value = false
}

function preferredPrompt() {
  try {
    return sessionStorage.getItem('dreamfactory_prompt')?.trim()
  } catch {
    return ''
  }
}

function selectTab(tab) {
  activeTab.value = tab
  const query = tab === 'list' ? { tab: 'list' } : draft.value.id ? { edit: draft.value.id } : {}
  router.replace({ name: 'scene', query })
}

function loadDraft(record) {
  draft.value = copyDraft(record)
  baseline.value = JSON.stringify(draft.value)
  nameError.value = ''
  openStep(0)
}

function replaceDraft(action) {
  if (!dirty.value) {
    action()
    return
  }
  Modal.confirm({
    title: '放弃未保存的修改？',
    content: '切换场景前，当前选择和参数会被清除。',
    okText: '放弃修改',
    cancelText: '继续编辑',
    autoFocusButton: 'cancel',
    onOk: action
  })
}

function startNewScene() {
  replaceDraft(() => {
    loadDraft()
    selectTab('custom')
  })
}

function editScene(id) {
  const record = savedVideoScenes.value.find((item) => item.id === id)
  if (!record) return
  if (draft.value.id === id) {
    selectTab('custom')
    return
  }
  replaceDraft(() => {
    loadDraft(record)
    selectTab('custom')
  })
}

async function saveScene() {
  nameError.value = draft.value.name.trim() ? '' : '请输入场景名称'
  if (nameError.value) {
    await nextTick()
    document.getElementById('video-scene-name')?.focus()
    return
  }

  const missing = steps.findIndex(({ kind }) => !availableSelections.value[kind].length)
  if (missing >= 0) {
    openStep(missing, true)
    message.warning('图片、角色和提示词各至少选择 1 项')
    return
  }
  if (!Number.isInteger(draft.value.duration) || draft.value.duration < 5 || draft.value.duration > 60) {
    message.warning('请输入 5 至 60 秒的整数时长')
    document.getElementById('video-scene-duration')?.focus()
    return
  }

  const existing = savedVideoScenes.value.find(({ id }) => id === draft.value.id)
  const timestamp = sceneTimestamp()
  const record = {
    ...copyDraft(draft.value),
    id: existing?.id || createAssetId('scene'),
    name: draft.value.name.trim(),
    createdAt: existing?.createdAt || timestamp,
    updatedAt: timestamp
  }
  for (const { kind, field } of steps) record[field] = availableSelections.value[kind].map(({ id }) => id)
  record.customPrompts = record.customPrompts.filter(({ id }) => record.promptIds.includes(id))
  savedVideoScenes.value = existing
    ? savedVideoScenes.value.map((item) => item.id === record.id ? record : item)
    : [record, ...savedVideoScenes.value]
  loadDraft(record)
  selectTab('list')
  message.success(existing ? '场景修改已保存' : '场景已保存到列表')
}

function duplicateScene(id) {
  const original = savedVideoScenes.value.find((item) => item.id === id)
  if (!original) return
  const timestamp = sceneTimestamp()
  const suffix = '（副本）'
  let name = original.name.slice(0, 50 - suffix.length) + suffix
  let index = 2
  while (savedVideoScenes.value.some((item) => item.name === name)) {
    const numberedSuffix = `（副本 ${index++}）`
    name = original.name.slice(0, 50 - numberedSuffix.length) + numberedSuffix
  }
  savedVideoScenes.value.unshift({
    ...copyDraft(original),
    id: createAssetId('scene'),
    name,
    status: 'draft',
    createdAt: timestamp,
    updatedAt: timestamp
  })
  message.success('副本已保存为草稿')
}

function removeScene(id) {
  savedVideoScenes.value = savedVideoScenes.value.filter((item) => item.id !== id)
  if (draft.value.id === id) loadDraft()
  message.success('场景已删除')
}

function useScene(id) {
  const record = savedVideoScenes.value.find((item) => item.id === id)
  if (!record) return
  const promptIndex = new Map([
    ...promptSourceAssets.value,
    ...(record.customPrompts || [])
  ].map((item) => [item.id, item]))
  const prompts = record.promptIds.map((promptId) => promptIndex.get(promptId)).filter(Boolean)
  if (!prompts.length || !record.imageIds.some((imageId) => availableAssets.value.images.some((item) => item.id === imageId))
    || !record.roleIds.some((roleId) => availableAssets.value.roles.some((item) => item.id === roleId))) {
    message.warning('选用的资产已发生变化，请编辑场景后再使用')
    return
  }
  rememberSession('dreamfactory_scene', {
    ...record,
    prompt: prompts.map(({ body }) => body).join('\n\n'),
    roleId: record.roleIds[0],
    sceneIds: record.imageIds.filter((item) => item.startsWith('preset-')).map((item) => Number(item.slice(7))),
    materialIds: record.imageIds.filter((item) => !item.startsWith('preset-'))
  })
  router.push({ name: 'batch', query: { scene: id } })
}

watch(() => route.query, ({ tab, edit, role, material, knowledge, source }) => {
  if (route.name !== 'scene') return
  if (tab === 'list') {
    activeTab.value = 'list'
    return
  }

  activeTab.value = 'custom'
  if (typeof edit === 'string' && edit !== draft.value.id) {
    const record = savedVideoScenes.value.find((item) => item.id === edit)
    if (!record) {
      message.info('该场景已不存在')
      selectTab('list')
      return
    }
    loadDraft(record)
  }
  if (availableAssets.value.images.some(({ id }) => id === material)) {
    selectItems('images', [material])
    openStep(0)
  }
  if (availableAssets.value.roles.some(({ id }) => id === role)) {
    selectItems('roles', [role])
    openStep(1)
  }
  if (assetKnowledgeGroups.value.some(({ id }) => id === knowledge)) draft.value.knowledgeId = knowledge

  const body = source === 'prompt' && preferredPrompt()
  if (body) {
    const existing = promptSourceAssets.value.find((entry) => entry.body?.trim() === body)
    if (existing) selectItems('prompts', [existing.id])
    else addInlinePrompt({ title: body.split('\n').find((line) => !line.startsWith('#') && line.trim())?.slice(0, 30) || '导入的提示词', body })
    openStep(2)
  }
}, { immediate: true })
</script>

<style scoped src="../styles/scenes.css"></style>
