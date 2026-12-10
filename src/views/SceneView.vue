<template>
  <main class="asset-page video-scene">
    <PageHeader title="AI 视频场景" desc="先确定知识库组，再选用该组的提示词，搭配图片和角色。">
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

        <div class="asset-panel scene-knowledge" :class="{ 'scene-knowledge-invalid': invalidKnowledge }">
          <span class="scene-knowledge-icon" aria-hidden="true"><BookOutlined /></span>
          <div class="scene-knowledge-copy">
            <label for="video-scene-knowledge">知识库组</label>
            <p id="scene-knowledge-hint">{{ knowledgeHint }}</p>
          </div>
          <a-select
            id="video-scene-knowledge"
            aria-describedby="scene-knowledge-hint"
            :value="knowledgeChoice"
            :options="knowledgeChoices"
            :status="invalidKnowledge ? 'error' : undefined"
            placeholder="请选择知识库组"
            @change="changeKnowledge"
          />
        </div>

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
            :key="currentStep.kind === 'prompts' ? 'prompts-' + (knowledgeChoice || '') : currentStep.kind"
            :kind="currentStep.kind"
            :items="availableAssets[currentStep.kind]"
            :selected-ids="availableSelections[currentStep.kind].map(({ id }) => id)"
            v-model:role-source="roleSource"
            :needs-knowledge="!knowledgeReady"
            :knowledge-name="knowledgeName"
            @toggle="toggleItem(currentStep.kind, $event)"
            @select-page="selectItems(currentStep.kind, $event)"
            @clear="clearStep(currentStep.kind)"
            @refresh="refreshStep(currentStep.kind)"
            @previous="openStep(activeStep - 1, true)"
            @next="nextStep"
            @open-prompts="openPromptWorkspace()"
            @choose-knowledge="focusKnowledge"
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
                <label for="video-scene-status">保存状态</label>
                <a-select id="video-scene-status" v-model:value="draft.status" :options="videoSceneStatusOptions" />
              </div>
            </div>

            <a-alert
              v-if="invalidSelections.length"
              class="scene-reference-alert"
              type="warning"
              show-icon
              message="有选用内容需要更新"
            >
              <template #description>
                <ul class="scene-reference-issues">
                  <li v-for="item in invalidSelections" :key="item.kind + item.id">
                    <span>{{ item.label }}<template v-if="item.mismatched">与当前知识库组不匹配</template></span>
                    <a-button v-if="item.template" type="link" size="small" @click="openPromptWorkspace(item.id)">套用模板</a-button>
                    <a-button v-else-if="item.inline" type="link" size="small" @click="saveLegacyPrompt(item.inline)">保存到我的提示词</a-button>
                    <a-button type="link" size="small" :aria-label="'移除' + item.label" @click="toggleItem(item.kind, item.id)">移除</a-button>
                  </li>
                </ul>
              </template>
            </a-alert>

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
          @toggle-status="toggleSceneStatus"
          @create="startNewScene"
        />
      </a-tab-pane>
    </a-tabs>
  </main>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  BookOutlined,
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
  favoriteAssetRoleIds,
  publicAssetRoles,
  readSavedAsset,
  useAssetFileUrls
} from '../data/assetStore'
import { inspectCreationScene } from '../data/creationWorkspace'
import { scenePresets } from '../data/mock'
import { builtInPromptTemplates, promptCategoryLabel } from '../data/promptCatalog'
import {
  isExamplePromptId, personalPromptRecords, promptMatchesKnowledge, savePromptEntry, savedPromptRecords, savedPromptTemplates
} from '../data/promptWorkspace'
import { savedVideoScenes, sceneTimestamp, videoSceneStatusOptions } from '../data/sceneWorkspace'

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
const noKnowledgeChoice = '__no_knowledge__'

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
    knowledgeMode: !record.knowledgeId && (record.knowledgeMode === 'none' || record.id) ? 'none' : undefined,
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
const roleSource = ref('public')
const sizeHint = computed(() => sizeOptions.find(({ value }) => value === draft.value.size)?.resolution)
const nameError = ref('')
const dirty = computed(() => JSON.stringify(draft.value) !== baseline.value)
const knowledgeOptions = computed(() => assetKnowledgeGroups.value.map(({ id, name }) => ({ value: id, label: name })))
const knowledgeChoices = computed(() => [...knowledgeOptions.value, { value: noKnowledgeChoice, label: '不使用知识库' }])
const knowledgeChoice = computed(() => draft.value.knowledgeId || (draft.value.knowledgeMode === 'none' ? noKnowledgeChoice : undefined))
const knowledgeName = computed(() => knowledgeOptions.value.find(({ value }) => value === draft.value.knowledgeId)?.label)
const invalidKnowledge = computed(() => Boolean(draft.value.knowledgeId && !knowledgeName.value))
const knowledgeReady = computed(() => Boolean(knowledgeChoice.value && !invalidKnowledge.value))
const knowledgeHint = computed(() => {
  if (invalidKnowledge.value) return '原知识库组已移除，请重新选择。'
  if (knowledgeName.value) return '提示词列表仅显示关联此知识库组的个人提示词。'
  if (knowledgeReady.value) return '提示词列表显示未关联知识库的个人提示词。'
  return '选择知识库组后，可选用该组的个人提示词。'
})

watch([draft, activeStep], () => {
  rememberSession(draftKey, dirty.value ? { draft: draft.value, step: activeStep.value } : null)
}, { deep: true })

const imageAssets = computed(() => assetMaterials.value.filter(({ type }) => type === 'image'))
const roleAssets = computed(() => [...publicAssetRoles, ...customAssetRoles.value])
const publicRoleIds = new Set(publicAssetRoles.map(({ id }) => id))
const favoriteRoleIds = computed(() => new Set(favoriteAssetRoleIds.value))
const fileImages = useAssetFileUrls(imageAssets)
const fileRoles = useAssetFileUrls(roleAssets)

const promptSourceAssets = computed(() => personalPromptRecords.value.filter(({ body }) => body?.trim()))
const promptsById = computed(() => new Map(promptSourceAssets.value.map((entry) => [entry.id, entry])))
const matchedPrompts = computed(() => knowledgeReady.value
  ? promptSourceAssets.value.filter((entry) => promptMatchesKnowledge(entry, draft.value.knowledgeId))
  : [])
const promptTemplates = computed(() => new Map(
  [...builtInPromptTemplates, ...savedPromptTemplates.value].map((item) => [item.id, item])
))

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
  roles: roleAssets.value.map((item) => {
    const isPublic = publicRoleIds.has(item.id)
    return {
      id: item.id,
      title: item.name,
      category: item.type,
      image: fileRoles.value[item.blobId] || item.image,
      background: item.bg,
      emoji: item.emoji,
      roleSource: isPublic ? 'public' : 'mine',
      favorite: isPublic && favoriteRoleIds.value.has(item.id)
    }
  }),
  prompts: matchedPrompts.value.map((item) => ({
    id: item.id,
    title: item.title,
    category: promptCategoryLabel(item.category),
    description: item.description || item.body
  }))
}))

const availableSelections = computed(() => Object.fromEntries(steps.map(({ kind, field }) => {
  const items = new Map(availableAssets.value[kind].map((item) => [item.id, item]))
  return [kind, draft.value[field].map((id) => items.get(id)).filter(Boolean)]
})))
const invalidSelections = computed(() => steps.flatMap(({ kind, field, label }) => {
  const availableIds = new Set(availableSelections.value[kind].map(({ id }) => id))
  return draft.value[field].filter((id) => !availableIds.has(id)).map((id) => {
    const missing = { kind, id, label: '已移除的' + label }
    if (kind !== 'prompts') return missing
    if (promptsById.value.has(id)) {
      const entry = promptsById.value.get(id)
      if (!knowledgeReady.value) return null
      const group = knowledgeOptions.value.find(({ value }) => value === entry.knowledgeId)?.label
        || entry.knowledgeName || (entry.knowledgeId ? '已移除的知识库组' : '未关联知识库')
      return { ...missing, mismatched: true, label: `${entry.title}（${group}）` }
    }
    const template = promptTemplates.value.get(id)
    if (template) return { ...missing, template, label: template.title + '（提示词模板）' }
    const inline = draft.value.customPrompts.find((item) => item.id === id && item.body?.trim())
    if (inline) return { ...missing, inline, label: (inline.title || '场景提示词') + '（未保存到我的提示词）' }
    if (isExamplePromptId(id)) return { ...missing, label: '原型示例提示词，请替换' }
    return missing
  }).filter(Boolean)
}))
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

function focusKnowledge() {
  document.getElementById('video-scene-knowledge')?.focus()
}

function setKnowledge(knowledgeId) {
  draft.value.knowledgeId = knowledgeId
  draft.value.knowledgeMode = knowledgeId ? undefined : 'none'
}

function changeKnowledge(value) {
  if (value === knowledgeChoice.value || !knowledgeChoices.value.some((item) => item.value === value)) return
  const knowledgeId = value === noKnowledgeChoice ? undefined : value
  const incompatibleIds = new Set(draft.value.promptIds.filter((id) => {
    const entry = promptsById.value.get(id)
    return entry && !promptMatchesKnowledge(entry, knowledgeId)
  }))
  if (!incompatibleIds.size) {
    setKnowledge(knowledgeId)
    return
  }
  Modal.confirm({
    title: '切换知识库组？',
    content: `切换后会从当前场景移除 ${incompatibleIds.size} 条不匹配的提示词，仍可在「我的提示词」中使用。`,
    okText: '切换并移除',
    cancelText: '取消',
    autoFocusButton: 'cancel',
    onOk() {
      setKnowledge(knowledgeId)
      draft.value.promptIds = draft.value.promptIds.filter((id) => !incompatibleIds.has(id))
    }
  })
}

function toggleItem(kind, id) {
  const field = fieldsByKind[kind]
  const selections = draft.value[field]
  if (selections.includes(id)) draft.value[field] = selections.filter((item) => item !== id)
  else selectItems(kind, [id])
}

function selectItems(kind, ids) {
  const field = fieldsByKind[kind]
  const options = new Set(availableAssets.value[kind].map(({ id }) => id))
  draft.value[field] = [...new Set([...draft.value[field], ...ids.filter((id) => options.has(id))])]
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
    roles: [[customAssetRoles, 'roles'], [favoriteAssetRoleIds, 'favorites']],
    prompts: [[savedPromptRecords, 'prompt-records'], [savedPromptTemplates, 'prompt-templates']]
  }
  for (const [state, key] of sources[kind]) {
    const latest = readSavedAsset(key, state.value)
    if (Array.isArray(latest)) state.value = latest
  }
  message.success(kind === 'prompts' ? '我的提示词已刷新' : '素材列表已刷新')
}

function nextStep() {
  if (currentStep.value.kind === 'prompts' && !knowledgeReady.value) {
    focusKnowledge()
    return
  }
  if (!availableSelections.value[currentStep.value.kind].length) {
    message.warning('请至少选择一' + currentStep.value.unit + currentStep.value.label)
    return
  }
  if (activeStep.value < steps.length - 1) openStep(activeStep.value + 1, true)
  else saveScene()
}

function saveLegacyPrompt(inline) {
  const { id, ...entry } = inline
  const saved = savePromptEntry(savedPromptRecords, { ...entry, source: 'manual' }, 'prompt')
  if (!saved) return
  draft.value.promptIds = draft.value.promptIds.map((promptId) => promptId === id ? saved.id : promptId)
  draft.value.customPrompts = draft.value.customPrompts.filter((item) => item.id !== id)
  openStep(2)
  message.success('已保存到我的提示词')
}

function useTransferredPrompt(promptId) {
  const entry = promptsById.value.get(promptId)
  if (!entry) {
    message.warning('请从我的提示词选择已保存的内容')
    openStep(2)
    return
  }

  if (!knowledgeChoice.value && (!entry.knowledgeId || knowledgeOptions.value.some(({ value }) => value === entry.knowledgeId))) {
    setKnowledge(entry.knowledgeId)
  }

  if (!knowledgeReady.value || !promptMatchesKnowledge(entry, draft.value.knowledgeId)) {
    message.warning('请在场景中选择与带入提示词匹配的知识库组')
    openStep(2)
    nextTick(focusKnowledge)
    return
  }

  selectItems('prompts', [entry.id])
  openStep(2)
}

function openPromptWorkspace(template) {
  const knowledge = knowledgeReady.value ? draft.value.knowledgeId : undefined
  router.push({
    name: 'prompt',
    query: { template, scene: draft.value.id, from: 'scene', knowledge, generate: knowledgeReady.value && !template ? 'batch' : undefined }
  })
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
  roleSource.value = 'public'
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
  if (!knowledgeReady.value) {
    message.warning('请选择知识库组，或选择不使用知识库')
    focusKnowledge()
    return
  }

  const invalid = invalidSelections.value[0]
  if (invalid) {
    openStep(steps.findIndex(({ kind }) => kind === invalid.kind), true)
    if (invalid.mismatched) message.warning('请移除与当前知识库组不匹配的提示词')
    else message.warning(invalid.kind === 'prompts' ? '请处理旧提示词后，从我的提示词选择' : '请移除失效内容并重新选择')
    return
  }

  const missing = steps.findIndex(({ kind }) => !availableSelections.value[kind].length)
  if (missing >= 0) {
    openStep(missing, true)
    message.warning('图片、角色和提示词各至少选择 1 项')
    return
  }
  if (!sizeHint.value) {
    message.warning('请选择支持的视频尺寸')
    document.getElementById('video-scene-size')?.focus()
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

function toggleSceneStatus(id, enabled) {
  const scene = savedVideoScenes.value.find((item) => item.id === id)
  if (!scene || enabled === (scene.status === 'active')) return

  if (enabled) {
    const { issues } = inspectCreationScene(id, { requireActive: false })
    if (issues.length) {
      message.warning(issues[0])
      return
    }
  }

  const updated = { ...scene, status: enabled ? 'active' : 'inactive', updatedAt: sceneTimestamp() }
  savedVideoScenes.value = savedVideoScenes.value.map((item) => item.id === id ? updated : item)
  if (draft.value.id === id) {
    draft.value.status = updated.status
    baseline.value = JSON.stringify(copyDraft(updated))
  }
  message.success(enabled ? '场景已启用' : '场景已停用')
}

function useScene(id) {
  const { issues } = inspectCreationScene(id)
  if (issues.length) {
    message.warning(issues[0])
    editScene(id)
    return
  }
  router.push({ name: 'batch', query: { scene: id } })
}

watch(() => route.query, ({ tab, edit, role, material, knowledge, source, prompt, step }) => {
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
  const transferredRole = availableAssets.value.roles.find(({ id }) => id === role)
  if (transferredRole) {
    selectItems('roles', [transferredRole.id])
    roleSource.value = transferredRole.roleSource
    openStep(1)
  }
  if (source === 'prompt') useTransferredPrompt(prompt)
  else if (knowledgeOptions.value.some(({ value }) => value === knowledge)) changeKnowledge(knowledge)
  if (step === 'prompts') openStep(2)
}, { immediate: true })
</script>

<style scoped src="../styles/scenes.css"></style>
<style scoped>
.scene-reference-alert { margin-top: 12px; overflow-wrap: anywhere; }
.scene-reference-issues { list-style: none; margin: 0; padding: 0; }
.scene-reference-issues li { margin-top: 3px; }
.scene-reference-issues :deep(.ant-btn-link) { min-height: 24px; padding: 0 3px; }
</style>
