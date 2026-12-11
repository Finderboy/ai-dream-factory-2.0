<template>
  <div class="prompt-workspace generate-workspace">
    <section class="prompt-panel generate-input" aria-labelledby="generate-input-title">
      <header class="prompt-panel-header">
        <div class="panel-title">
          <span class="panel-icon"><ThunderboltOutlined aria-hidden="true" /></span>
          <div>
            <h2 id="generate-input-title">场景提示词智能体</h2>
            <p>{{ batchMode ? '同一个创作需求可按多个模板生成提示词。' : '描述视频需求，再选择适合的模板。' }}</p>
          </div>
        </div>
        <a-button size="small" @click="emit('manual')">
          <PlusOutlined aria-hidden="true" /> 手动新增
        </a-button>
      </header>

      <div class="prompt-panel-body generate-form">
        <a-radio-group v-model:value="generationMode" :disabled="running" aria-label="生成方式" button-style="solid">
          <a-radio-button value="single">单条生成</a-radio-button>
          <a-radio-button value="batch">批量生成</a-radio-button>
        </a-radio-group>

        <div class="form-field">
          <div class="field-heading">
            <label for="prompt-knowledge">企业知识库 <span>选填</span></label>
            <a-button type="link" size="small" class="refresh-knowledge" :disabled="running" @click="refreshKnowledge">
              <ReloadOutlined aria-hidden="true" /> 刷新列表
            </a-button>
          </div>
          <a-select
            id="prompt-knowledge"
            v-model:value="knowledgeId"
            :options="knowledgeOptions"
            :disabled="running"
            placeholder="请选择知识库"
            show-search
            option-filter-prop="label"
          />
          <p class="field-help">{{ batchMode ? '本批提示词将关联所选知识库。' : '引用公司简介和所选知识库资料作为创作参考。' }}</p>
        </div>

        <div class="form-field">
          <div class="field-heading">
            <label for="prompt-brief">描述你想要的视频</label>
            <span class="character-count">{{ brief.length }} / {{ maxBriefLength }}</span>
          </div>
          <a-textarea
            id="prompt-brief"
            v-model:value="brief"
            :rows="5"
            :maxlength="maxBriefLength"
            :disabled="running"
            :status="briefError ? 'error' : undefined"
            :aria-describedby="briefError ? 'prompt-brief-error' : undefined"
            placeholder="想拍什么、拍给谁看？例如，为一款便携咖啡杯制作 15 秒带货短片，突出防漏和通勤携带。"
            @update:value="briefError = ''"
          />
          <p v-if="briefError" id="prompt-brief-error" class="field-error" role="alert">{{ briefError }}</p>
          <div class="idea-row">
            <span>试试灵感</span>
            <button v-for="idea in ideas" :key="idea.label" type="button" class="idea-chip" :disabled="running" @click="applyIdea(idea)">
              {{ idea.label }} <ArrowUpOutlined aria-hidden="true" />
            </button>
          </div>
        </div>

        <div class="form-field template-field">
          <div class="field-heading">
            <h3>视频提示词模板</h3>
            <a-button v-if="!batchMode" size="small" class="match-button" :disabled="running" @click="autoMatch">
              <ThunderboltOutlined aria-hidden="true" /> AI 自动匹配
            </a-button>
            <span v-else class="batch-template-count" aria-live="polite">已选 {{ batchTemplates.length }} 个模板</span>
          </div>
          <a-checkbox-group
            v-model:value="selectedIndustries"
            :disabled="running"
            class="template-industry-filter"
            role="group"
            aria-label="按适用行业筛选模板"
          >
            <span>适用行业</span>
            <a-checkbox v-for="industry in promptTemplateIndustries" :key="industry.value" :value="industry.value">
              {{ industry.label }}
            </a-checkbox>
          </a-checkbox-group>
          <ul v-if="groups.length" class="template-groups">
            <li v-for="group in groups" :key="group.id" class="template-group" :class="{ 'group-selected': selectedTemplateCategories.has(group.id) }">
              <button
                class="group-toggle"
                type="button"
                :disabled="running"
                :aria-expanded="expandedGroupId === group.id"
                :aria-controls="`prompt-templates-${group.id}`"
                @click="expandedGroupId = expandedGroupId === group.id ? '' : group.id"
              >
                <span :class="`template-icon tone-${group.id}`"><component :is="groupIcons[group.id] || AppstoreOutlined" /></span>
                <span class="group-label">{{ group.label }}</span>
                <span class="group-count">{{ group.templates.length }} 个</span>
                <DownOutlined class="group-chevron" aria-hidden="true" />
              </button>
              <div v-if="expandedGroupId === group.id" :id="`prompt-templates-${group.id}`" class="template-children">
                <button
                  v-for="item in group.templates"
                  :key="item.id"
                  type="button"
                  class="template-option"
                  :class="{ 'template-selected': activeTemplateIds.has(item.id) }"
                  :aria-pressed="activeTemplateIds.has(item.id)"
                  :disabled="running || (batchMode && !activeTemplateIds.has(item.id) && batchTemplates.length >= remaining)"
                  @click="chooseTemplate(item)"
                >
                  <span class="template-option-main">
                    <strong>{{ item.title }}</strong>
                    <small>{{ item.description }}</small>
                  </span>
                  <CheckCircleFilled v-if="activeTemplateIds.has(item.id)" class="template-check" aria-hidden="true" />
                </button>
                <div v-if="!group.templates.length" class="template-empty">
                  提炼的模板可保存到对应分类。
                  <a-button type="link" size="small" @click="emit('reverse', {})">提示词提炼智能体</a-button>
                </div>
              </div>
            </li>
          </ul>
          <p v-else class="template-empty">当前行业暂无模板</p>
          <template v-if="batchMode">
            <ul v-if="batchTemplates.length" class="batch-template-chips" aria-label="已选模板">
              <li v-for="template in batchTemplates" :key="template.id">
                {{ template.title }}
                <button type="button" :aria-label="'移除模板 ' + template.title" :disabled="running" @click="chooseTemplate(template)">
                  <CloseOutlined aria-hidden="true" />
                </button>
              </li>
            </ul>
            <p v-if="batchTemplates.length > remaining" class="field-error" role="alert">剩余 {{ remaining }} 次生成额度，请移除部分模板。</p>
            <p v-else-if="!remaining" class="field-help">今日生成额度已用完。</p>
            <p v-else class="field-help">每个模板生成 1 条提示词，消耗 1 次额度。</p>
          </template>
          <p v-else-if="selectedTemplate" class="selected-template" aria-live="polite">
            已选 <strong>{{ selectedTemplate.title }}</strong>
          </p>
        </div>

        <fieldset class="form-field preference-field" :disabled="running">
          <legend>优化倾向</legend>
          <div class="preference-grid">
            <label v-for="option in preferences" :key="option.value" class="preference-option" :class="{ 'preference-active': preference === option.value }">
              <input v-model="preference" name="prompt-preference" type="radio" :value="option.value" />
              <span><strong>{{ option.label }}</strong><small>{{ option.description }}</small></span>
            </label>
          </div>
        </fieldset>

        <div class="generate-actions">
          <span class="sample-caption">原型演示 · 示例生成</span>
          <a-button v-if="batchMode" type="primary" :loading="running" :disabled="!canGenerateBatch" @click="startBatchGeneration">
            <ThunderboltOutlined aria-hidden="true" /> {{ batchTemplates.length ? `生成 ${batchTemplates.length} 条提示词` : '请选择模板' }}
          </a-button>
          <div v-else>
            <a-button :disabled="running || !remaining" @click="openGuide"><MessageOutlined aria-hidden="true" /> 先聊聊需求</a-button>
            <a-button type="primary" :loading="running" :disabled="!remaining" @click="startGeneration()">
              <ThunderboltOutlined aria-hidden="true" /> 一键生成
            </a-button>
          </div>
        </div>
      </div>
    </section>

    <section ref="resultPanel" class="prompt-panel generate-result" aria-labelledby="generate-result-title">
      <header class="prompt-panel-header">
        <div class="panel-title">
          <span class="panel-icon"><FileTextOutlined /></span>
          <div>
            <h2 id="generate-result-title">生成结果</h2>
            <p>{{ batchMode ? '批量生成的提示词' : running ? '正在整理镜头和文案' : '视频提示词' }}</p>
          </div>
        </div>
        <a-button v-if="!batchMode" size="small" :disabled="!result.trim() || running" @click="copyResult">
          <CopyOutlined aria-hidden="true" /> 复制
        </a-button>
      </header>

      <div v-if="batchMode && (running || batchDrafts.length)" class="prompt-panel-body batch-results">
        <div v-if="running" class="generation-status" role="status">
          <span><LoadingOutlined aria-hidden="true" /> 正在生成 {{ batchTemplates.length }} 条提示词…</span>
          <a-button type="link" size="small" @click="cancelGeneration">取消生成</a-button>
        </div>
        <template v-else>
          <div class="batch-result-bar">
            <div class="batch-result-source">
              <strong>已生成 {{ batchDrafts.length }} 条</strong>
              <span>{{ batchDrafts[0].knowledgeName || noKnowledgeLabel }}</span>
            </div>
            <a-checkbox
              :checked="allBatchDraftsSelected"
              :indeterminate="selectedBatchDrafts.length > 0 && !allBatchDraftsSelected"
              :disabled="!unsavedBatchDrafts.length"
              @change="selectAllBatch($event.target.checked)"
            >全选待保存</a-checkbox>
          </div>
          <ul class="batch-result-list" aria-label="本批提示词">
            <li v-for="draft in batchDrafts" :key="draft.id" class="batch-result-item">
              <a-checkbox
                :checked="selectedDraftIds.includes(draft.id) && !savedBatchPrompts.has(draft.id)"
                :disabled="savedBatchPrompts.has(draft.id)"
                :aria-label="'选择' + draft.title"
                @change="selectBatchDraft(draft.id, $event.target.checked)"
              />
              <details class="batch-draft-preview">
                <summary><span>{{ draft.title }}</span><a-tag v-if="savedBatchPrompts.has(draft.id)" color="success">已保存</a-tag></summary>
                <div class="batch-draft-body">{{ draft.body }}</div>
              </details>
              <a-button
                type="link"
                size="small"
                class="batch-edit-button"
                :aria-label="'编辑提示词 ' + draft.title"
                @click="openBatchEdit(draft)"
              >
                <EditOutlined aria-hidden="true" /> 编辑
              </a-button>
            </li>
          </ul>
          <div class="batch-result-bar batch-save-actions">
            <span aria-live="polite">已选 {{ selectedBatchDrafts.length }} 条</span>
            <a-button type="primary" :disabled="!selectedBatchDrafts.length" @click="emit('save-batch', selectedBatchDrafts)">
              <SaveOutlined aria-hidden="true" /> 保存选中到我的提示词
            </a-button>
          </div>
        </template>
      </div>

      <div v-else-if="!batchMode && (running || result)" class="prompt-panel-body result-editor">
        <div v-if="running" class="generation-status" role="status">
          <span><LoadingOutlined aria-hidden="true" /> 正在生成提示词…</span>
          <a-button type="link" size="small" @click="cancelGeneration">取消生成</a-button>
        </div>
        <label for="generated-prompt" class="visually-hidden">生成结果</label>
        <a-textarea id="generated-prompt" v-model:value="result" :readonly="running" :rows="20" />
        <div class="result-meta"><span>{{ running ? '预览生成进度' : '可直接编辑提示词内容' }}</span><span>{{ result.length }} 字</span></div>

        <form v-if="showRefinement && !running" class="refinement-panel" @submit.prevent="refine">
          <label for="prompt-refinement">继续优化</label>
          <a-textarea
            id="prompt-refinement"
            v-model:value="refinement"
            placeholder="例如：开场更简洁，突出使用场景，改为 15 秒竖屏。"
            :rows="2"
            :maxlength="1000"
          />
          <div class="refinement-actions">
            <a-button size="small" @click="showRefinement = false">取消</a-button>
            <a-button type="primary" size="small" html-type="submit" :disabled="!refinement.trim() || !remaining">应用优化</a-button>
          </div>
        </form>

        <div v-if="!running" class="result-actions">
          <div>
            <a-button type="link" :disabled="!result.trim() || !remaining" @click="showRefinement = !showRefinement">
              <EditOutlined aria-hidden="true" /> 继续优化
            </a-button>
            <a-button type="link" :disabled="!result.trim()" @click="emit('reverse', { title: resultMeta.title, body: result.trim() })">
              <SwapOutlined aria-hidden="true" /> 提示词提炼智能体
            </a-button>
          </div>
          <div>
            <a-button :disabled="!result.trim()" @click="emitResult('save')"><SaveOutlined aria-hidden="true" /> 保存提示词</a-button>
            <a-button type="primary" :disabled="!result.trim()" @click="emitResult('use')">
              {{ resultIsSaved ? '带入场景' : '保存并带入场景' }} <ArrowRightOutlined aria-hidden="true" />
            </a-button>
          </div>
        </div>
      </div>

      <div v-else class="prompt-empty result-empty">
        <div class="empty-art" aria-hidden="true">
          <span class="empty-paper"><FileTextOutlined /></span>
          <span class="empty-spark"><ThunderboltOutlined /></span>
        </div>
        <h3>还没有生成结果</h3>
        <p>{{ batchMode ? '填写创作需求并选择模板，生成后勾选要保存的提示词。' : '填好创作需求后，生成镜头、口播和声音提示词。' }}</p>
      </div>

      <footer class="generate-result-footer">
        <FileTextOutlined aria-hidden="true" /> 保存后可在「我的提示词」中继续使用
      </footer>
    </section>

    <a-modal
      :open="Boolean(batchEdit)"
      title="编辑提示词"
      :width="720"
      :ok-text="savedBatchPrompts.has(batchEdit?.id) ? '保存修改' : '应用修改'"
      :ok-button-props="{ disabled: !canApplyBatchEdit }"
      cancel-text="取消"
      @ok="applyBatchEdit"
      @cancel="batchEdit = null"
    >
      <div v-if="batchEdit" class="batch-edit-fields">
        <label for="batch-edit-title">提示词标题</label>
        <a-input id="batch-edit-title" v-model:value="batchEdit.title" />
        <label for="batch-edit-body">提示词正文</label>
        <a-textarea id="batch-edit-body" v-model:value="batchEdit.body" :rows="12" />
      </div>
    </a-modal>

    <a-modal :open="guideOpen" title="先聊聊需求" :width="480" :footer="null" @cancel="closeGuide">
      <div class="prompt-guide">
        <p class="guide-progress">第 {{ guideIndex + 1 }} 个问题，共 {{ guideQuestions.length }} 个</p>
        <h3><label for="prompt-guide-answer">{{ currentGuide.question }}</label></h3>
        <a-input id="prompt-guide-answer" v-model:value="guideAnswers[guideIndex]" :placeholder="currentGuide.placeholder" :maxlength="240" @press-enter="nextGuide" />
        <div class="guide-suggestions">
          <button v-for="choice in currentGuide.choices" :key="choice" type="button" class="idea-chip" @click="guideAnswers[guideIndex] = choice">{{ choice }}</button>
        </div>
        <div class="guide-actions">
          <a-button v-if="guideIndex > 0" @click="guideIndex--">上一步</a-button>
          <a-button v-else @click="closeGuide">取消</a-button>
          <a-button type="primary" :disabled="!guideAnswers[guideIndex].trim()" @click="nextGuide">
            {{ guideIndex === guideQuestions.length - 1 ? '生成提示词' : '下一步' }}
          </a-button>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import {
  AppstoreOutlined, ArrowRightOutlined, ArrowUpOutlined, BuildOutlined, CheckCircleFilled, CloseOutlined,
  CopyOutlined, DownOutlined, EditOutlined, FileTextOutlined, LoadingOutlined, MessageOutlined,
  PlaySquareOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SwapOutlined, ThunderboltOutlined, VideoCameraOutlined
} from '@ant-design/icons-vue'
import { assetKnowledgeGroups, createAssetId, readSavedAsset } from '../data/assetStore'
import { describeKnowledge } from '../data/knowledgeContext'
import { generationExamples as ideas, promptCategories, promptTemplateIndustries } from '../data/promptCatalog.js'

const props = defineProps({
  templates: { type: Array, default: () => [] },
  savedPrompts: { type: Array, default: () => [] },
  remaining: { type: Number, default: 30 },
  seed: { type: Object, default: null }
})
const emit = defineEmits(['complete', 'save', 'save-batch', 'use', 'reverse', 'manual'])

const maxBriefLength = 6000
const groupIcons = {
  industry: BuildOutlined,
  speech: MessageOutlined,
  drama: PlaySquareOutlined,
  cinematic: VideoCameraOutlined,
  custom: EditOutlined
}
const preferences = [
  { value: 'faithful', label: '忠实优化', description: '保留原有信息，整理镜头和表达' },
  { value: 'creative', label: '创意增强', description: '补充镜头构思和叙事节奏' }
]
const guideQuestions = [
  { label: '目标受众', question: '这支视频主要拍给谁看？', placeholder: '如首次了解产品的通勤人群', choices: ['潜在客户', '新手用户', '已有品牌用户'] },
  { label: '创作目的', question: '希望观众看完后得到什么？', placeholder: '如理解产品如何解决日常问题', choices: ['了解产品卖点', '学会使用方法', '产生购买兴趣'] },
  { label: '视频规格', question: '希望使用什么时长和画面比例？', placeholder: '如 30 秒，16:9 横屏', choices: ['15 秒，9:16 竖屏', '30 秒，9:16 竖屏', '60 秒，16:9 横屏'] }
]

const brief = ref('')
const briefError = ref('')
const generationMode = ref('single')
const batchMode = computed(() => generationMode.value === 'batch')
const noKnowledgeLabel = '不使用企业知识库'
const knowledgeId = ref('')
const refreshedKnowledge = ref(null)
const knowledgeGroups = computed(() => refreshedKnowledge.value ?? assetKnowledgeGroups.value)
const knowledgeOptions = computed(() => [
  { value: '', label: noKnowledgeLabel },
  ...knowledgeGroups.value.map((group) => ({ value: group.id, label: group.name }))
])
const selectedKnowledge = computed(() => describeKnowledge(knowledgeGroups.value.find(({ id }) => id === knowledgeId.value)))
const preference = ref('faithful')
const expandedGroupId = ref('')
const selectedIndustries = ref([])
const selectedTemplateId = ref('')
const selectedTemplate = computed(() => props.templates.find((item) => item.id === selectedTemplateId.value))
const selectedBatchTemplateIds = ref([])
const templatesById = computed(() => new Map(props.templates.map((item) => [item.id, item])))
const batchTemplates = computed(() => selectedBatchTemplateIds.value.map((id) => templatesById.value.get(id)).filter(Boolean))
const activeTemplates = computed(() => batchMode.value ? batchTemplates.value : [selectedTemplate.value].filter(Boolean))
const activeTemplateIds = computed(() => new Set(activeTemplates.value.map(({ id }) => id)))
const selectedTemplateCategories = computed(() => new Set(activeTemplates.value.map(({ category }) => category)))
const canGenerateBatch = computed(() => batchTemplates.value.length > 0 && batchTemplates.value.length <= props.remaining)
const visibleTemplates = computed(() => {
  if (!selectedIndustries.value.length) return props.templates
  return props.templates.filter((template) => !template.industries?.length
    || selectedIndustries.value.some((industry) => template.industries.includes(industry)))
})
const groups = computed(() => promptCategories.map((group) => ({
  ...group,
  templates: visibleTemplates.value.filter((item) => item.category === group.id)
})).filter((group) => !selectedIndustries.value.length || group.templates.length))

const result = ref('')
const resultPanel = ref(null)
const resultMeta = ref({})
const resultIsSaved = computed(() => Boolean(resultMeta.value.id && props.savedPrompts.some((item) =>
  item.id === resultMeta.value.id && item.body?.trim() === result.value.trim()
)))
const batchDrafts = ref([])
const selectedDraftIds = ref([])
const savedBatchPrompts = computed(() => new Map(props.savedPrompts.map((prompt) => [prompt.id, prompt])))
const batchEdit = ref(null)
const canApplyBatchEdit = computed(() => Boolean(batchEdit.value?.title.trim() && batchEdit.value?.body.trim()))
const unsavedBatchDrafts = computed(() => batchDrafts.value.filter(({ id }) => !savedBatchPrompts.value.has(id)))
const selectedBatchDrafts = computed(() => unsavedBatchDrafts.value.filter(({ id }) => selectedDraftIds.value.includes(id)))
const allBatchDraftsSelected = computed(() => unsavedBatchDrafts.value.length > 0
  && unsavedBatchDrafts.value.length === selectedBatchDrafts.value.length)
const running = ref(false)
const showRefinement = ref(false)
const refinement = ref('')
const guideOpen = ref(false)
const guideIndex = ref(0)
const guideAnswers = ref([])
const currentGuide = computed(() => guideQuestions[guideIndex.value])
let outputTimer
let batchTimer
let previousResult = ''

function refreshKnowledge() {
  const savedGroups = readSavedAsset('knowledge', assetKnowledgeGroups.value)
  refreshedKnowledge.value = Array.isArray(savedGroups)
    ? savedGroups.filter((item) => item && item.id != null && typeof item.name === 'string')
    : null
  if (!selectedKnowledge.value) knowledgeId.value = ''
  message.success('知识库列表已刷新')
}

function selectAllBatch(checked) {
  selectedDraftIds.value = checked ? unsavedBatchDrafts.value.map(({ id }) => id) : []
}

function selectBatchDraft(id, checked) {
  selectedDraftIds.value = checked ? [...selectedDraftIds.value, id] : selectedDraftIds.value.filter((value) => value !== id)
}

function openBatchEdit(draft) {
  const { id, title, body } = savedBatchPrompts.value.get(draft.id) || draft
  batchEdit.value = { id, title, body }
}

function applyBatchEdit() {
  if (!canApplyBatchEdit.value) return
  const { id, title, body } = batchEdit.value
  const draft = batchDrafts.value.find((entry) => entry.id === id)
  if (!draft) return

  const saved = savedBatchPrompts.value.get(id)
  const edited = { ...(saved || draft), title: title.trim(), body: body.trim() }
  batchDrafts.value = batchDrafts.value.map((entry) => entry.id === id ? edited : entry)
  batchEdit.value = null
  if (saved) emit('save', edited)
  else message.success('已更新本条提示词')
}

function matchTemplate(text, preferredCategory) {
  const source = text.toLowerCase()
  let match = null
  let bestScore = 0

  for (const item of visibleTemplates.value) {
    const keywords = Array.isArray(item.keywords) ? item.keywords : []
    const score = keywords.reduce((count, word) => count + Number(source.includes(word.toLowerCase())), 0)
      + Number(item.category === preferredCategory) * 4
    if (score > bestScore) {
      match = item
      bestScore = score
    }
  }

  return match ?? visibleTemplates.value.find((item) => item.category === 'speech') ?? visibleTemplates.value[0]
}

function selectTemplate(template) {
  if (!template) return
  if (batchMode.value) {
    if (!selectedBatchTemplateIds.value.includes(template.id) && batchTemplates.value.length < props.remaining) {
      selectedBatchTemplateIds.value.push(template.id)
    }
  } else {
    selectedTemplateId.value = template.id
  }
  expandedGroupId.value = template.category
}

function chooseTemplate(template) {
  if (batchMode.value && selectedBatchTemplateIds.value.includes(template.id)) {
    selectedBatchTemplateIds.value = selectedBatchTemplateIds.value.filter((id) => id !== template.id)
    return
  }
  selectTemplate(template)
}

function applyIdea(idea) {
  brief.value = idea.text
  briefError.value = ''
  if (!batchMode.value) selectTemplate(matchTemplate(idea.text, idea.category))
}

function hasBrief() {
  if (brief.value.trim()) return true
  briefError.value = '请先填写视频需求'
  nextTick(() => document.getElementById('prompt-brief')?.focus())
  return false
}

function autoMatch() {
  if (!hasBrief()) return
  const template = matchTemplate(brief.value)
  if (template) selectTemplate(template)
}

function openGuide() {
  if (!props.remaining || !hasBrief()) return
  guideAnswers.value = guideQuestions.map(() => '')
  guideIndex.value = 0
  guideOpen.value = true
}

function closeGuide() {
  guideOpen.value = false
}

function nextGuide() {
  if (!guideOpen.value || !guideAnswers.value[guideIndex.value].trim()) return
  if (guideIndex.value < guideQuestions.length - 1) {
    guideIndex.value += 1
    return
  }
  closeGuide()
  startGeneration(guideAnswers.value)
}

function videoSpec(text) {
  const durations = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(分钟|秒)/g)]
  const match = durations.at(-1)
  const requested = match ? Number(match[1]) * (match[2] === '分钟' ? 60 : 1) : 30
  const duration = Number.isFinite(requested) && requested >= 3 ? Math.round(requested) : 30
  const ratios = [...text.matchAll(/\b(9\s*[:：]\s*16|16\s*[:：]\s*9|1\s*[:：]\s*1|4\s*[:：]\s*5)\b/g)]
  const ratio = ratios.at(-1)?.[0].replace(/\s/g, '').replace('：', ':') ?? (text.includes('横屏') ? '16:9' : '9:16')
  return { duration, ratio }
}

function shotTime(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':')
}

function fillTemplate(template, { request, duration, ratio, knowledge, audience, objective, creative }) {
  if (!template?.body) return ''
  const subject = request.match(/(?:围绕|以|关于)[「“《]([^」”》]+)[」”》]/)?.[1]
    || request.match(/(?:^|[，。；\s])为\s*([^，。！？：\n]{1,28}?)(?:制作|拍摄|创作)/)?.[1]?.trim()
  const briefAudience = request.match(/(?:面向|受众(?:是|为|：)?)\s*([^，。！？\n]{1,30})/)?.[1]
  const viewers = audience || briefAudience || '需求指定的受众'
  const topic = subject || '本次创作主题'
  const product = subject || knowledge?.productKeywords?.split(/[\n、，]/).find((item) => item.trim())?.trim()
  const company = knowledge?.companyName || '需求中填写的企业名称'
  const subjectVariables = {
    视频主题: topic, 讲解主题: topic, 视觉主题: topic, 主题: topic, 话题: topic,
    主体: subject || product || '需求指定的主体',
    产品: product || '需求指定的产品',
    产品名称: product || '需求指定的产品',
    新品: product || '需求指定的新品'
  }
  const variables = {
    ...subjectVariables,
    视频总时长: `${duration} 秒`,
    时长: `${duration} 秒`,
    画面比例: ratio,
    公司名称: company, 企业名称: company, 品牌名称: company,
    目标受众: viewers, 目标观众: viewers, 目标用户: viewers, 受众: viewers,
    核心卖点: knowledge?.sellingPoints?.split('\n').find((item) => item.trim()) || '已有资料明确的卖点',
    创作目的: objective || '本次创作需求中指定的目标',
    节奏: creative ? '有变化的剪辑节奏' : '清楚稳定的叙述节奏'
  }
  const sectionLabels = new Set([
    '视频概述', '视频主题', '视频设定', '镜头安排', '分镜', '分镜文案', '画面', '动作',
    '风格', '时长', '声音与字幕', '声音信息', '字幕信息', '制作信息', '核心变量'
  ])
  const replaceLabels = (text) => text.replace(/【([^】]+)】/g, (_, name) => {
    const key = name.trim()
    return Object.hasOwn(variables, key) ? variables[key] : `需求中确认的${key}`
  })
  return template.body.split('\n').map((line) => {
    const label = line.match(/^\s*【([^】]+)】/)
    if (!label || (!sectionLabels.has(label[1].trim()) && line.trim() !== label[0].trim())) {
      return replaceLabels(line)
    }
    return label[0] + replaceLabels(line.slice(label[0].length))
  }).join('\n')
}

function makeVideoPrompt({ request, template, knowledge, answers = [] }) {
  const [audience, objective, requestedSpec] = answers
  const { duration, ratio } = videoSpec([request, requestedSpec].filter(Boolean).join(' '))
  const creative = preference.value === 'creative'
  const firstCut = Math.max(1, Math.round(duration * 0.18))
  const lastCut = Math.min(duration - 1, Math.max(firstCut + 1, Math.round(duration * 0.76)))
  const frameCuts = [0, firstCut, lastCut, duration]
  const shotsByCategory = {
    industry: [
      ['场景与主体', '广角固定镜头', '交代作业环境，切到产品或流程主体，带出核心需求。'],
      ['工艺或产品细节', '跟拍中景与关键特写', '串联操作步骤，展示关键部件、动作顺序和结果。'],
      ['成果与应用', '成品特写后拉回中景', '用实际使用画面收束，配一行字幕概括重点。']
    ],
    speech: [
      ['开场抓住注意力', '人物正面中近景', '出镜者直视镜头，以一个问题或熟悉的使用场景引出主题。'],
      ['展示与说明', '中景口播切操作特写', '交替使用人物口播和使用细节画面。每个卖点配一个看得见的例子。'],
      ['回顾重点', '以固定近景收尾', '回到人物或产品，简洁总结要点，并给出与目标一致的下一步。']
    ],
    drama: [
      ['交代关系', '全景交代环境后切双人中景', '快速让观众认识主要人物、场景和眼前的目标。'],
      ['推动冲突', '中景正反打，穿插反应特写', '用动作和对话交代冲突变化。保持空间和道具连续。'],
      ['回应开场', '人物近景或关键道具特写', '用清楚的动作或反转完成情节，给观众留下一个明确的结果。']
    ],
    cinematic: [
      ['建立空间和气氛', '广角缓慢推进', '以有层次的构图交代空间、光影和主体的相对位置。'],
      ['揭示细节', '中近景切细节特写', '从场景移动到质感细节，视线和运动方向保持连贯。'],
      ['收束情绪', '固定近景，留出停顿', '放慢剪切节奏，停留在最能代表主题的视觉细节上。']
    ],
    custom: [
      ['开场', '采用模板指定的开场景别', '建立模板要求的主体、视角和场景，优先呈现核心问题。'],
      ['主体', '根据动作需要切换景别', '按照模板结构推进信息或动作，镜头变化对应叙述重心。'],
      ['结尾', '采用模板指定的收尾镜头', '回扣主题，收束在能明确传递目标的画面与一句文案。']
    ]
  }
  const shots = shotsByCategory[template?.category] ?? shotsByCategory.speech
  const briefContext = [
    request,
    audience && `面向 ${audience}。`,
    objective && `视频目标为 ${objective}。`
  ].filter(Boolean).join('\n')
  const knowledgeContext = knowledge && [
    `关联知识库：${knowledge.name}`,
    knowledge.companyName && `公司名称：${knowledge.companyName}`,
    knowledge.companyIntroduction && `公司简介：${knowledge.companyIntroduction}`,
    knowledge.introduction && knowledge.introduction !== knowledge.companyIntroduction && `知识库简介：${knowledge.introduction}`,
    knowledge.productKeywords && `产品主题词：${knowledge.productKeywords}`,
    knowledge.sellingPoints && `产品卖点：${knowledge.sellingPoints}`
  ].filter(Boolean).join('\n')
  const storyboard = shots.map(([title, camera, direction], index) => [
    `### 镜头 ${index + 1} · ${title}`,
    `- 时间：${shotTime(frameCuts[index])}–${shotTime(frameCuts[index + 1])}`,
    `- 景别与运镜：${camera}`,
    `- 画面：${direction}`
  ].join('\n')).join('\n\n')
  const templateContext = fillTemplate(template, { request, duration, ratio, knowledge, audience, objective, creative })

  return [
    `## 视频概述\n${briefContext}\n采用 ${ratio} 画幅，预计 ${duration} 秒。`,
    knowledgeContext && `## 创作参考\n${knowledgeContext}`,
    `## 分镜文案\n${storyboard}`,
    `## 声音与字幕\n人声清晰，音乐低于口播音量。字幕随关键内容分句出现，保持安全边距。\n${creative ? '加入呼应主题的环境音和过渡镜头，让开场与结尾形成视觉呼应。' : '口播与画面以提供的事实为准，风格和节奏贴合原始需求。'}`,
    templateContext && `## 模板执行要点 · ${template.title}\n${templateContext}`
  ].filter(Boolean).join('\n\n')
}

function startGeneration(answers = []) {
  if (running.value || !props.remaining || !hasBrief()) return
  const request = brief.value.trim()
  const template = selectedTemplate.value ?? matchTemplate(request)
  const knowledge = selectedKnowledge.value
  if (template && !selectedTemplate.value) selectTemplate(template)
  showRefinement.value = false

  streamResult(makeVideoPrompt({ request, template, knowledge, answers }), {
    title: request.split('\n')[0].slice(0, 40),
    category: template?.category ?? 'custom',
    templateId: template?.id,
    knowledgeId: knowledge?.id,
    knowledgeName: knowledge?.name
  })
}

function startBatchGeneration() {
  if (running.value || !canGenerateBatch.value) return
  if (!hasBrief()) return
  const knowledge = selectedKnowledge.value
  const request = brief.value.trim()
  const title = request.split('\n')[0].slice(0, 32)
  const drafts = batchTemplates.value.map((template) => ({
    id: createAssetId('prompt'),
    title: `${title} · ${template.title}`,
    body: makeVideoPrompt({ request, template, knowledge }),
    category: template.category,
    templateId: template.id,
    knowledgeId: knowledge?.id,
    knowledgeName: knowledge?.name
  }))

  running.value = true
  batchTimer = setTimeout(() => {
    batchDrafts.value = drafts
    selectedDraftIds.value = drafts.map(({ id }) => id)
    running.value = false
    emit('complete', drafts.length)
  }, 700)
}

function streamResult(text, metadata) {
  previousResult = result.value
  result.value = ''
  running.value = true
  if (window.matchMedia('(max-width: 1040px)').matches) {
    nextTick(() => resultPanel.value?.scrollIntoView({ block: 'start' }))
  }
  let progress = 0
  const steps = 14

  outputTimer = setInterval(() => {
    progress += 1
    result.value = text.slice(0, Math.ceil(text.length * progress / steps))
    if (progress < steps) return
    clearInterval(outputTimer)
    running.value = false
    resultMeta.value = metadata
    emit('complete')
    nextTick(() => {
      const editor = resultPanel.value?.querySelector('textarea')
      if (editor) editor.scrollTop = 0
    })
  }, 95)
}

function cancelGeneration(silent = false) {
  clearInterval(outputTimer)
  clearTimeout(batchTimer)
  running.value = false
  if (!batchMode.value) result.value = previousResult
  if (silent !== true) message.info('已取消生成')
}

function refine() {
  const instruction = refinement.value.trim()
  const original = result.value.trim()
  if (!instruction || !original || running.value || !props.remaining) return
  const concise = /精简|简洁|缩短/.test(instruction)
  const refined = concise
    ? original.split('\n').filter((line, index, lines) => line || lines[index - 1]).join('\n')
    : original
  showRefinement.value = false
  refinement.value = ''
  streamResult(`${refined}\n\n## 进一步优化\n${instruction}`, { ...resultMeta.value })
}

function resultPayload() {
  return {
    ...resultMeta.value,
    title: resultMeta.value.title || brief.value.trim().split('\n')[0].slice(0, 40) || '视频提示词',
    body: result.value.trim(),
    category: resultMeta.value.category ?? selectedTemplate.value?.category ?? 'custom'
  }
}

function emitResult(action) {
  if (!result.value.trim()) return
  if (!resultMeta.value.id) resultMeta.value = { ...resultMeta.value, id: createAssetId('prompt') }
  emit(action, resultPayload())
}

async function copyResult() {
  if (!result.value.trim()) return
  try {
    await navigator.clipboard.writeText(result.value.trim())
    message.success('已复制提示词')
  } catch {
    const editor = document.getElementById('generated-prompt')
    editor?.focus()
    editor?.select()
    message.info('提示词已选中，可手动复制')
  }
}

watch(() => props.seed, (seed) => {
  if (!seed) return
  if (running.value) cancelGeneration(true)
  generationMode.value = seed.mode === 'batch' ? 'batch' : 'single'
  briefError.value = ''
  refinement.value = ''
  showRefinement.value = false
  const template = props.templates.find((item) => item.id === seed.templateId)
  if (template) {
    if (!visibleTemplates.value.includes(template)) selectedIndustries.value = []
    selectTemplate(template)
  }
  if (Object.hasOwn(seed, 'knowledgeId')) knowledgeId.value = seed.knowledgeId || ''
  if (batchMode.value) return
  if (seed.templateId && !seed.id && !seed.body) {
    result.value = ''
    resultMeta.value = {}
    return
  }
  resultMeta.value = {
    id: seed.id, title: seed.title, category: seed.category,
    templateId: seed.templateId,
    knowledgeId: seed.knowledgeId, knowledgeName: seed.knowledgeName
  }
  result.value = seed.body ?? ''
  brief.value = seed.title ?? ''
  knowledgeId.value = seed.knowledgeId ?? ''
  if (!template) {
    selectedTemplateId.value = ''
    expandedGroupId.value = ''
  }
}, { immediate: true })

onBeforeUnmount(() => {
  clearInterval(outputTimer)
  clearTimeout(batchTimer)
})
</script>

<style scoped>
.panel-title,
.field-heading,
.idea-row,
.group-toggle,
.template-option,
.preference-option,
.generate-actions,
.generate-actions > div,
.result-meta,
.result-actions,
.result-actions > div,
.generation-status,
.guide-actions,
.guide-suggestions,
.refinement-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.prompt-panel-header { justify-content: space-between; }
.panel-title { gap: 11px; min-width: 0; }
.panel-title h2 { margin: 0; font-size: 16px; color: #27243a; }
.panel-title p { margin: 3px 0 0; font-size: 12px; color: #716e84; }
.panel-icon {
  display: grid;
  place-items: center;
  flex: 0 0 34px;
  height: 34px;
  border-radius: 9px;
  background: #f0ebff;
  color: #7552ef;
  font-size: 16px;
}

.generate-form { display: grid; gap: 17px; }
.form-field { min-width: 0; margin: 0; }
.form-field :deep(.ant-select) { width: 100%; }
.field-heading { justify-content: space-between; margin-bottom: 7px; gap: 4px; }
.field-heading h3,
.field-heading label,
.preference-field legend {
  margin: 0;
  color: #343047;
  font-size: 13px;
  font-weight: 650;
}
.field-heading label > span,
.character-count,
.field-help {
  font-size: 11px;
  color: #716e84;
  font-weight: 400;
}
.field-heading label > span { margin-left: 3px; }
.character-count { font-variant-numeric: tabular-nums; flex: none; }
.field-help { margin: 6px 0 0; line-height: 1.55; }
.field-error { margin: 5px 0 0; color: #c93b55; font-size: 12px; }

.refresh-knowledge { padding-inline: 0; color: #6547dc; font-size: 12px; }
.generate-form :deep(.ant-input),
.generate-form :deep(.ant-select-selector),
.result-editor :deep(.ant-input),
.batch-edit-fields :deep(.ant-input),
.prompt-guide :deep(.ant-input) {
  border-color: #dddceb;
  border-radius: 8px;
}
.generate-form :deep(.ant-input-status-error) { border-color: #e25468; }
.generate-form :deep(textarea.ant-input),
.result-editor :deep(textarea.ant-input) {
  color: #343047;
  line-height: 1.7;
}

.idea-row { flex-wrap: wrap; margin-top: 8px; gap: 6px; }
.idea-row > span { color: #716e84; font-size: 11px; margin-right: 2px; }
.idea-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid #eae6f7;
  padding: 4px 9px;
  border-radius: 6px;
  background: #f8f6fd;
  color: #5b4b83;
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.idea-chip .anticon { transform: rotate(45deg); font-size: 9px; }
.idea-chip:hover { background: #f2edff; color: #543aba; border-color: #ded4fa; }
.idea-chip:disabled { cursor: default; opacity: .65; }
.match-button { color: #6144c7; border-color: #e6defb; background: #f8f5ff; font-size: 12px; }

.template-industry-filter { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; color: #625b75; font-size: 12px; }
.template-industry-filter :deep(.ant-checkbox-wrapper) { margin: 0; color: #3e3853; font-size: 12px; }
.template-groups { display: grid; gap: 6px; list-style: none; padding: 0; margin: 0; }
.template-group { min-width: 0; border: 1px solid #ece9f3; border-radius: 8px; background: #fff; }
.group-selected { border-color: #e3d9ff; }
.group-toggle {
  width: 100%;
  padding: 6px 9px;
  min-height: 43px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: #343047;
  text-align: left;
  cursor: pointer;
}
.group-toggle:not(:disabled):hover { background: #faf9ff; }
.group-toggle:disabled { cursor: default; }
.template-icon { display: grid; flex: 0 0 29px; height: 29px; place-items: center; border-radius: 6px; background: #f4edff; color: #7750d3; font-size: 14px; }
.tone-industry { background: #eae7ff; color: #5f51d5; }
.tone-speech { background: #e6f2fd; color: #3077b6; }
.tone-drama { background: #f6eafb; color: #8e53ad; }
.tone-cinematic { background: #e7f5ef; color: #238366; }
.tone-custom { background: #eeebfb; color: #6b50b5; }
.group-label { font-size: 12px; font-weight: 620; min-width: 0; overflow-wrap: anywhere; flex: 1; }
.group-count { color: #777288; font-size: 11px; white-space: nowrap; }
.group-chevron { color: #777288; font-size: 10px; margin-inline: 2px; transition: transform .16s ease; }
.group-toggle[aria-expanded="true"] .group-chevron { transform: rotate(180deg); }
.template-children { display: grid; gap: 5px; border-top: 1px solid #f0edf6; padding: 7px; }
.template-option {
  justify-content: space-between;
  width: 100%;
  border: 1px solid #f0edf6;
  padding: 7px 9px;
  border-radius: 6px;
  background: #faf9fd;
  color: #343047;
  text-align: left;
  cursor: pointer;
}
.template-option:hover,
.template-selected { background: #f3efff; border-color: #e2d8fb; }
.template-option:disabled { cursor: default; }
.template-option-main { min-width: 0; display: grid; gap: 2px; }
.template-option-main strong { font-size: 12px; font-weight: 650; }
.template-option-main small { color: #6d677e; font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.template-check { color: #6d4de1; }
.selected-template,
.template-empty { color: #716e84; font-size: 11px; }
.selected-template { margin: 6px 0 0; }
.selected-template strong { color: #6347c5; font-weight: 600; }
.template-empty { padding: 5px 7px; }
.template-empty :deep(.ant-btn) { font-size: 11px; }

.batch-template-count { color: #6547dc; font-size: 12px; font-weight: 600; }
.batch-template-chips { display: flex; flex-wrap: wrap; gap: 5px; list-style: none; margin: 9px 0 0; padding: 0; }
.batch-template-chips li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 5px 3px 8px;
  border: 1px solid #e7ddfb;
  border-radius: 5px;
  background: #f6f2ff;
  color: #6247be;
  font-size: 11px;
  overflow-wrap: anywhere;
}
.batch-template-chips button {
  display: grid;
  place-items: center;
  flex: 0 0 17px;
  min-height: 17px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.batch-template-chips button:not(:disabled):hover { background: #e7dcff; }
.batch-template-chips button:disabled { opacity: .65; cursor: default; }

.preference-field { border: 0; padding: 0; }
.preference-field legend { width: auto; padding: 0; margin: 0 0 7px; }
.preference-grid { display: grid; gap: 7px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.preference-option {
  width: 100%;
  min-height: 53px;
  padding: 8px 10px;
  border: 1px solid #eae7f3;
  border-radius: 8px;
  cursor: pointer;
}
.preference-active { background: #f6f2ff; border-color: #c8b8fa; }
.preference-option input { margin: 0; flex: none; accent-color: #7552ef; }
.preference-option strong, .preference-option small { display: block; }
.preference-option strong { color: #3b3055; font-size: 12px; font-weight: 650; }
.preference-option small { margin-top: 3px; color: #71687f; font-size: 11px; line-height: 1.45; }

.generate-actions,
.result-meta,
.result-actions,
.generation-status,
.guide-actions {
  justify-content: space-between;
  flex-wrap: wrap;
}
.generate-actions > div,
.result-actions > div { flex-wrap: wrap; }
.generate-actions .ant-btn,
.result-actions .ant-btn { font-size: 12px; }
.sample-caption { color: #777288; font-size: 11px; }
.generate-result { display: flex; flex-direction: column; min-height: 570px; }
.generate-result .prompt-panel-header > .ant-btn { flex: none; }
.result-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 9px;
}
.result-editor :deep(textarea.ant-input) { flex: 1; min-height: 385px; resize: vertical; }
.refinement-panel :deep(textarea.ant-input) { min-height: 48px; }
.generation-status {
  padding: 6px 9px;
  border-radius: 7px;
  color: #6044c1;
  background: #f5f0ff;
  font-size: 12px;
}
.generation-status .ant-btn { padding-inline: 4px; color: #6044c1; font-size: 12px; }
.result-meta { color: #716e84; padding-bottom: 6px; font-size: 11px; }
.result-actions { border-top: 1px solid #eeebf4; padding-top: 10px; }
.result-actions :deep(.ant-btn-link) { padding-inline: 4px; color: #6144c7; }
.result-actions :deep(.ant-btn-link:disabled) { color: #aaa4b8; }

.batch-results { display: flex; flex: 1; flex-direction: column; gap: 13px; }
.batch-result-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.batch-result-source { min-width: 0; display: flex; align-items: center; gap: 8px; }
.batch-result-source strong { flex: none; color: #343047; font-size: 13px; }
.batch-result-source > span {
  padding: 3px 7px;
  border-radius: 5px;
  background: #f4efff;
  color: #6547dc;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.batch-result-bar :deep(.ant-checkbox-wrapper) { flex: none; color: #5e5572; font-size: 12px; }
.batch-result-list { list-style: none; display: grid; gap: 7px; margin: 0; padding: 0 2px; max-height: 476px; overflow-y: auto; }
.batch-result-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 9px;
  padding: 8px 11px;
  border: 1px solid #eae6f3;
  border-radius: 8px;
}
.batch-result-item:has(.batch-draft-preview[open]) { border-color: #ded4fa; background: #fdfbff; }
.batch-result-item :deep(.ant-checkbox-wrapper) { margin-top: 3px; }
.batch-edit-button { padding-inline: 3px; color: #6144c7; font-size: 12px; }
.batch-edit-fields { display: grid; gap: 8px; }
.batch-edit-fields label { color: #343047; font-size: 13px; font-weight: 650; }
.batch-edit-fields :deep(textarea.ant-input) { line-height: 1.65; }
.batch-draft-preview { min-width: 0; }
.batch-draft-preview summary { padding: 3px 0; color: #413457; cursor: pointer; font-size: 13px; font-weight: 580; }
.batch-draft-preview summary::marker { color: #8063d9; }
.batch-draft-preview summary span { overflow-wrap: anywhere; }
.batch-draft-preview :deep(.ant-tag) { margin-left: 7px; margin-right: 0; }
.batch-draft-body {
  max-height: 290px;
  overflow: auto;
  margin: 6px 0 1px;
  border-top: 1px solid #ede7f7;
  padding-top: 8px;
  color: #554d69;
  font-size: 12px;
  line-height: 1.65;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.batch-save-actions { margin-top: auto; padding-top: 10px; border-top: 1px solid #eeebf4; }
.batch-save-actions > span { color: #716e84; font-size: 12px; }

.result-empty {
  display: grid;
  place-content: center;
  justify-items: center;
  flex: 1;
  min-height: 420px;
  padding: 22px 15px;
  text-align: center;
}
.result-empty h3 { margin: 15px 0 5px; color: #38314e; font-size: 15px; }
.result-empty p { margin: 0; color: #716e84; font-size: 12px; }
.empty-art {
  display: grid;
  position: relative;
  place-items: center;
  width: 78px;
  height: 73px;
  border-radius: 22px;
  background: radial-gradient(circle at 70% 25%, #f7f3ff 2%, #f0eaff 59%, #edeafa);
}
.empty-paper {
  display: grid;
  place-items: center;
  width: 39px;
  height: 48px;
  border: 1px solid #e3daf8;
  border-radius: 9px;
  color: #8063d9;
  background: #fff;
  font-size: 23px;
  transform: rotate(-8deg);
}
.empty-spark {
  position: absolute;
  right: 8px;
  bottom: 11px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  border: 2px solid #fff;
  background: #7750ef;
  color: #fff;
  font-size: 12px;
}
.generate-result-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-top: 1px solid #eeebf4;
  border-radius: 0 0 13px 13px;
  padding: 11px;
  color: #716e84;
  background: #faf9fc;
  font-size: 11px;
}

.refinement-panel { display: grid; gap: 7px; padding: 11px; border-radius: 8px; background: #f8f5fd; }
.refinement-panel label { font-size: 12px; font-weight: 650; color: #483764; }
.refinement-actions { justify-content: flex-end; }
.prompt-guide { display: grid; gap: 10px; padding-top: 6px; }
.guide-progress { margin: 0; font-size: 12px; color: #7054ca; }
.prompt-guide h3 { margin: 0; color: #332948; font-size: 16px; }
.guide-suggestions { flex-wrap: wrap; }
.guide-actions { padding-top: 5px; }
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  clip: rect(0, 0, 0, 0);
  overflow: hidden;
  white-space: nowrap;
  border: 0;
}

@media (max-width: 600px) {
  .generate-result { min-height: 360px; }
  .result-empty { min-height: 285px; }
  .result-editor :deep(textarea.ant-input) { min-height: 320px; }
  .refinement-panel :deep(textarea.ant-input) { min-height: 48px; }
  .sample-caption { display: none; }
  .generate-actions > div { width: 100%; }
  .generate-actions .ant-btn { flex: 1; }
  .preference-option { padding-inline: 7px; }
}
</style>
