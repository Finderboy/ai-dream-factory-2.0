<template>
  <div class="prompt-workspace reverse-workspace">
    <section class="prompt-panel" aria-labelledby="reverse-source-heading">
      <header class="prompt-panel-header">
        <h2 id="reverse-source-heading"><SwapOutlined aria-hidden="true" /> 提示词提炼智能体</h2>
        <a-button size="small" @click="fillExample" :disabled="Boolean(job)">载入示例</a-button>
      </header>

      <form class="prompt-panel-body reverse-form" @submit.prevent="startReverse">
        <div class="prompt-field">
          <div class="prompt-field-top">
            <label for="reverse-source" class="prompt-label">粘贴完整提示词</label>
            <span class="reverse-count">{{ source.length.toLocaleString('zh-CN') }} / 55,000</span>
          </div>
          <a-textarea
            id="reverse-source"
            ref="sourceInput"
            v-model:value="source"
            :maxlength="sourceLimit"
            :rows="12"
            :disabled="Boolean(job)"
            :status="sourceError ? 'error' : undefined"
            :aria-invalid="Boolean(sourceError)"
            :aria-describedby="sourceError ? 'reverse-source-error' : 'reverse-source-hint'"
            class="reverse-source-input"
            placeholder="粘贴一段已验证有效的视频提示词，保留视频概述、分镜和声音要求。"
            @update:value="sourceError = ''"
          />
          <p v-if="sourceError" id="reverse-source-error" class="reverse-error" role="alert">{{ sourceError }}</p>
          <p v-else id="reverse-source-hint" class="prompt-hint">保留分镜、节奏与画面要求，将品牌、地点等具体信息提炼为变量。</p>
        </div>

        <div class="prompt-field">
          <label for="reverse-title" class="prompt-label">模板名称 <small class="reverse-optional">选填</small></label>
          <a-input
            id="reverse-title"
            v-model:value="requestedTitle"
            :maxlength="60"
            :disabled="Boolean(job)"
            placeholder="留空时根据原提示词命名"
          />
        </div>

        <a-button type="primary" size="large" block html-type="submit" :loading="job?.type === 'reverse'" :disabled="Boolean(job) || remaining <= 0">
          <template #icon><SwapOutlined aria-hidden="true" /></template>
          {{ job?.type === 'reverse' ? '正在提炼模板' : '开始提炼模板' }}
        </a-button>
        <p v-if="remaining <= 0" class="prompt-hint reverse-quota">今日提炼次数已用完，已保存的模板仍可打开和编辑。</p>

        <div class="reverse-saved">
          <label for="reverse-saved" class="prompt-label">继续编辑已保存的模板</label>
          <div class="reverse-saved-controls">
            <a-select
              id="reverse-saved"
              v-model:value="selectedTemplate"
              :options="savedOptions"
              :disabled="Boolean(job) || !savedOptions.length"
              :placeholder="savedOptions.length ? '选择要打开的模板' : '暂无已保存的模板'"
              show-search
              option-filter-prop="label"
            />
            <a-button :disabled="Boolean(job) || !selectedTemplate" @click="reopenTemplate">打开编辑</a-button>
          </div>
        </div>
      </form>
    </section>

    <section ref="resultPanel" class="prompt-panel reverse-result" aria-labelledby="reverse-result-heading" :aria-busy="Boolean(job)">
      <header class="prompt-panel-header">
        <h2 id="reverse-result-heading"><FileTextOutlined aria-hidden="true" /> 提炼结果</h2>
        <a-button size="small" :disabled="!draft?.body.trim() || Boolean(job)" @click="copyTemplate">
          <template #icon><CopyOutlined aria-hidden="true" /></template>
          复制模板
        </a-button>
      </header>

      <div v-if="!draft && !job" class="prompt-empty reverse-empty">
        <div class="reverse-empty-art" aria-hidden="true">
          <div class="reverse-art-sheet"><FileTextOutlined /></div>
          <div class="reverse-art-code"><CodeOutlined /></div>
        </div>
        <h3>提炼可复用的模板</h3>
        <p>粘贴一份提示词，提取可替换变量和分镜写法。<br />确认草稿后，即可在场景提示词智能体中选用。</p>
      </div>

      <div v-else class="prompt-panel-body reverse-editor">
        <div v-if="job" class="reverse-progress" role="status">
          <div class="reverse-progress-top">
            <span><LoadingOutlined aria-hidden="true" /> {{ progressText }}</span>
            <a-button size="small" @click="cancelJob()">取消请求</a-button>
          </div>
          <a-progress :percent="progress" :show-info="false" size="small" status="active" stroke-color="#7c5cff" />
        </div>

        <template v-if="draft">
          <div class="reverse-fields-grid">
            <div class="prompt-field">
              <label for="reverse-template-name" class="prompt-label">模板名称</label>
              <a-input id="reverse-template-name" v-model:value="draft.title" :maxlength="60" :disabled="Boolean(job)" placeholder="输入模板名称" />
            </div>
            <div class="prompt-field">
              <label for="reverse-template-category" class="prompt-label">保存分类</label>
              <a-select id="reverse-template-category" v-model:value="draft.category" :options="categoryOptions" :disabled="Boolean(job)" />
            </div>
          </div>

          <div class="prompt-field">
            <label for="reverse-template-description" class="prompt-label">模板简介</label>
            <a-input
              id="reverse-template-description"
              v-model:value="draft.description"
              :maxlength="160"
              :disabled="Boolean(job)"
              placeholder="说明适用场景或拍摄方法"
            />
          </div>

          <div class="prompt-field">
            <div class="prompt-field-top">
              <label for="reverse-template-body" class="prompt-label">模板正文</label>
              <span class="reverse-count">{{ draft.body.length.toLocaleString('zh-CN') }} 字</span>
            </div>
            <a-textarea
              id="reverse-template-body"
              v-model:value="draft.body"
              :rows="11"
              :maxlength="templateLimit"
              :disabled="Boolean(job)"
              class="reverse-body-input"
              placeholder="使用【变量】标记生成时可替换的内容。"
            />
          </div>

          <div v-if="variables.length" class="reverse-variables" aria-label="可替换变量">
            <span>变量</span>
            <span v-for="variable in variables.slice(0, 8)" :key="variable" class="reverse-variable">{{ variable }}</span>
            <span v-if="variables.length > 8">另有 {{ variables.length - 8 }} 项</span>
          </div>

          <div class="reverse-assist">
            <div class="prompt-field">
              <label for="reverse-instruction" class="prompt-label"><BulbOutlined aria-hidden="true" /> AI 辅助修改</label>
              <a-textarea
                id="reverse-instruction"
                v-model:value="instruction"
                :rows="2"
                :maxlength="500"
                :disabled="Boolean(job)"
                placeholder="例如：压缩冗长描述，补充横屏画幅要求。"
              />
            </div>
            <div class="reverse-assist-actions">
              <a-button :disabled="!instruction.trim() || !draft.body.trim() || Boolean(job)" :loading="job?.type === 'revise'" @click="reviseTemplate">
                应用修改
              </a-button>
              <a-button v-if="revisionBackup" type="link" :disabled="Boolean(job)" @click="restoreRevision">恢复修改前</a-button>
            </div>
          </div>

          <div class="reverse-footer">
            <p class="prompt-hint" aria-live="polite">{{ saveStatus }}</p>
            <div class="reverse-footer-actions">
              <a-button v-if="draft.id && !isDirty" :disabled="Boolean(job)" @click="useTemplate">场景提示词智能体</a-button>
              <a-button type="primary" :disabled="!canSave || Boolean(job)" @click="saveTemplate">
                <template #icon><SaveOutlined aria-hidden="true" /></template>
                确认保存
              </a-button>
            </div>
          </div>
        </template>

        <div v-else class="reverse-skeleton" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { message, Modal } from 'ant-design-vue'
import {
  BulbOutlined,
  CodeOutlined,
  CopyOutlined,
  FileTextOutlined,
  LoadingOutlined,
  SaveOutlined,
  SwapOutlined
} from '@ant-design/icons-vue'
import { createAssetId } from '../data/assetStore'
import { promptCategories, reverseExample } from '../data/promptCatalog'

const props = defineProps({
  templates: { type: Array, default: () => [] },
  remaining: { type: Number, default: 0 },
  seed: { type: Object, default: null }
})

const emit = defineEmits(['complete', 'save-template', 'use-template'])
const sourceLimit = 55000
const templateLimit = 60000
const source = ref('')
const requestedTitle = ref('')
const sourceInput = ref(null)
const resultPanel = ref(null)
const sourceError = ref('')
const selectedTemplate = ref()
const draft = ref(null)
const savedDraft = ref('')
const instruction = ref('')
const revisionBackup = ref('')
const job = ref(null)
const progress = ref(0)
let jobTimer

const savedOptions = computed(() => props.templates.map(({ id, title }) => ({ value: id, label: title })))
const categoryOptions = promptCategories.map(({ id, label }) => ({ value: id, label }))
const isDirty = computed(() => draft.value && JSON.stringify(draft.value) !== savedDraft.value)
const canSave = computed(() => Boolean(draft.value?.title.trim() && draft.value?.category && draft.value?.body.trim() && isDirty.value))
const saveStatus = computed(() => {
  if (draft.value?.id && !isDirty.value) return '已保存到模板库'
  return draft.value?.id ? '有未保存的修改' : '保存后可在场景提示词智能体中选用'
})
const progressText = computed(() => {
  if (job.value?.type === 'revise') return '正在根据要求调整模板'
  if (progress.value < 40) return '正在识别原文结构'
  if (progress.value < 75) return '正在提炼可替换变量'
  return '正在整理模板草稿'
})

watch(() => props.seed, (seed) => {
  if (!seed?.body) return
  cancelJob(false)
  source.value = seed.body.slice(0, sourceLimit)
  requestedTitle.value = (seed.title || '').slice(0, 60)
  sourceError.value = ''
}, { immediate: true })

const fieldNames = new Map(Object.entries({
  主题: '视频主题', 视频主题: '视频主题', 创作主题: '视频主题',
  产品: '产品名称', 产品名称: '产品名称', 品牌: '品牌名称', 品牌名: '品牌名称', 品牌名称: '品牌名称',
  公司: '企业名称', 公司名称: '企业名称', 公司简称: '企业名称', 企业名称: '企业名称', 企业简称: '企业名称',
  地点: '拍摄地点', 拍摄地点: '拍摄地点', 拍摄场地: '拍摄地点', 拍摄场景: '拍摄地点',
  受众: '目标观众', 目标用户: '目标观众', 目标群体: '目标观众', 目标受众: '目标观众', 目标观众: '目标观众',
  人物: '出镜人物', 出镜人物: '出镜人物', 主角: '出镜人物',
  卖点: '核心卖点', 核心卖点: '核心卖点'
}))
const fieldPattern = /^(\s*(?:[-*•]\s+)?(?:#{1,6}\s+)?(?:(?:【([^】]+)】|\*\*([^*]+)\*\*)\s*[:：]?\s*|([^:：\n]{1,18})\s*[:：]\s*))(.+)$/u
const headingPattern = /^\s*#{1,6}\s+/u
const shotPattern = /^\s*(?:#{1,6}\s+)?(?:\*{1,2})?(?:分镜|镜号|镜头)\s*[一二三四五六七八九十\d]/u
const shotSectionPattern = /^\s*(?:#{1,6}\s+|【)?(?:分镜|镜头)(?:文案|结构|脚本|安排)?】?\s*$/u
const shotTimePattern = /^\s*(?:[-*•]\s+)?(?:\d{1,2}\s*[:：]\s*\d{2}|\d+)\s*[-–—至~～]\s*(?:\d{1,2}\s*[:：]\s*\d{2}|\d+)(?:\s*秒)?\s*(?:[：:]|$)/u
const durationPattern = /\d+(?:[.．]\d+)?\s*(?:[-至–—]\s*\d+(?:[.．]\d+)?\s*)?(?:秒(?:钟)?|分钟)/gu
const ratioPattern = /\b\d{1,2}\s*[:：]\s*\d{1,2}\b/gu
const aspectPattern = /\b(?:9\s*[:：]\s*16|16\s*[:：]\s*9|1\s*[:：]\s*1|3\s*[:：]\s*4|4\s*[:：]\s*[35]|21\s*[:：]\s*9)\b/gu
const inlineFields = [
  [/(?:为|给)\s*[“「《"]?([^，。；、！？：:\n【】]{2,24}?)[”」》"]?\s*(?=制作|拍摄|创作)/gu, '产品名称'],
  [/(?:主题为|主题是)([^，。；、\n【】]{2,30})/gu, '视频主题'],
  [/(?:位于|拍摄地点为|地点是|取景于|拍摄于)([^，。；、\n【】]{2,30})/gu, '拍摄地点'],
  [/(?:品牌|公司|企业)(?:为|名为|叫作)([^，。；、\n【】]{2,24})/gu, '品牌名称'],
  [/(?:出镜者是|出镜人物为|主角是)([^，。；、\n【】]{2,30})/gu, '出镜人物'],
  [/面向([^，。；、\n【】]{2,25})/gu, '目标观众']
]

const variables = computed(() => {
  const body = draft.value?.body || ''
  const section = /(?:^|\n)### 可替换变量\n([\s\S]*?)(?=\n#{1,6}\s|$)/u.exec(body)?.[1]
  if (section) return [...new Set([...section.matchAll(/【([^【】\n]{1,24})】/gu)].map((match) => match[1]))]
  const known = new Set([...fieldNames.values(), '视频总时长', '画面比例'])
  return [...new Set([...body.matchAll(/【([^【】\n]{1,24})】/gu)].map((match) => match[1]).filter((name) => known.has(name)))]
})

function readField(line) {
  const [, prefix, bracketed, bold, plain, text] = line.match(fieldPattern) || []
  return prefix ? { prefix, name: (bracketed || bold || plain).trim(), text: text.trim() } : null
}

function classifyTemplate(text) {
  if (/工厂|车间|生产线|组装|流水线|制造/u.test(text)) return '工厂纪实分镜模板'
  if (/口播|主播|解说|讲解|直播/u.test(text)) return '口播讲解模板'
  if (/角色|对话|剧情|反转|对白/u.test(text)) return '剧情短片分镜模板'
  if (/风光|航拍|电影感|城市|景观/u.test(text)) return '氛围短片分镜模板'
  if (/产品|商品|展示|使用步骤/u.test(text)) return '产品演示分镜模板'
  return '视频分镜模板'
}

function extractTemplate(text, title) {
  const lines = text.replace(/\r\n?/g, '\n').trim().split('\n')
  const used = new Set()
  const entities = new Map()
  const variable = (name) => {
    used.add(name)
    return '【' + name + '】'
  }

  for (const line of lines) {
    const field = readField(line)
    const name = field && fieldNames.get(field.name)
    if (name && field.text.length >= 2 && field.text.length <= 60 && !/[【】。；]/u.test(field.text)) {
      entities.set(field.text, name)
    }
    for (const [pattern, kind] of inlineFields) {
      for (const [, value] of line.matchAll(pattern)) {
        const entity = value.trim().replace(/^[“「《"]|[”」》"]$/gu, '')
        if (entity.length > 1 && !entities.has(entity)) entities.set(entity, kind)
      }
    }
  }

  const originals = [...entities.keys()].sort((a, b) => b.length - a.length)
  const escaped = originals.map((value) => value.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&'))
  const originalPattern = escaped.length ? new RegExp(escaped.join('|'), 'gu') : null
  let insideShot = false
  let hasShots = false
  const generalized = lines.map((line) => {
    if (shotPattern.test(line) || shotSectionPattern.test(line) || shotTimePattern.test(line)) {
      hasShots = true
      insideShot = true
    } else if (/^\s*(?:#{1,3}\s+|【)(?:声音|字幕|制作|约束|视频概述|整体参数)/u.test(line)) {
      insideShot = false
    }

    const field = readField(line)
    const variableName = field && fieldNames.get(field.name)
    if (variableName && (!insideShot || /产品|品牌|企业|公司|地点/u.test(variableName))) {
      return field.prefix + variable(variableName)
    }

    let output = originalPattern ? line.replace(originalPattern, (word) => variable(entities.get(word))) : line
    output = output.replace(/\d{1,2}\s*[:：]\s*\d{1,2}(?=\s*(?:画幅|画面|比例|竖屏|横屏))/gu, () => variable('画面比例'))
    if (field && /^(?:画幅|画面比例|视频比例|比例)$/u.test(field.name)) {
      output = output.replace(ratioPattern, () => variable('画面比例'))
    }
    if (!insideShot && !/^(?:起止时间|镜头时长|片段时长|镜头时间)$/u.test(field?.name || '')) {
      output = output.replace(durationPattern, () => variable('视频总时长')).replace(aspectPattern, () => variable('画面比例'))
    }
    return output
  }).join('\n')

  const sections = [
    used.size && !lines.includes('### 可替换变量') ? '### 可替换变量\n' + [...used].map((name) => '- 【' + name + '】').join('\n') : '',
    lines.some((line) => headingPattern.test(line)) ? generalized : '### 创作要求\n' + generalized,
    hasShots ? '' : '### 分镜结构\n- 开场：用一个动作或细节交代主题。\n- 展开：依次展示关键信息，并设置对应镜头和声音。\n- 收束：用总结画面或一句行动引导结束。'
  ]
  return {
    title: (title.trim() || classifyTemplate(text)).slice(0, 60),
    category: 'custom',
    description: hasShots ? '适用于保留既有分镜、画面节奏与制作要求，并替换具体创作信息。' : '适用于将同类创作需求整理为有开场、展开和收束的镜头方案。',
    body: sections.filter(Boolean).join('\n\n').slice(0, templateLimit)
  }
}

function runJob(type, onComplete) {
  job.value = { type }
  progress.value = 8
  if (type === 'reverse') showMobileResult()
  jobTimer = setInterval(() => {
    if (progress.value >= 92) {
      clearInterval(jobTimer)
      job.value = null
      onComplete()
      return
    }
    progress.value += 14
  }, type === 'reverse' ? 155 : 110)
}

function showMobileResult() {
  if (window.matchMedia('(max-width: 1040px)').matches) {
    nextTick(() => resultPanel.value?.scrollIntoView({ block: 'start' }))
  }
}

function cancelJob(notify = true) {
  if (!job.value) return
  clearInterval(jobTimer)
  job.value = null
  progress.value = 0
  if (notify) message.info('已取消本次请求')
}

function fillExample() {
  source.value = reverseExample
  requestedTitle.value = ''
  sourceError.value = ''
  sourceInput.value?.focus()
}

function replaceDraft(action) {
  if (!isDirty.value) {
    action()
    return
  }
  Modal.confirm({
    title: '替换当前草稿？',
    content: '当前模板的修改还未保存。',
    okText: '替换草稿',
    cancelText: '继续编辑',
    onOk: action
  })
}

function startReverse() {
  if (job.value || props.remaining <= 0) return
  const text = source.value.trim()
  if (!text) {
    sourceError.value = '请先粘贴提示词'
    sourceInput.value?.focus()
    return
  }
  const title = requestedTitle.value
  replaceDraft(() => runJob('reverse', () => {
    draft.value = extractTemplate(text, title)
    savedDraft.value = ''
    revisionBackup.value = ''
    instruction.value = ''
    emit('complete')
  }))
}

function reopenTemplate() {
  const record = props.templates.find(({ id }) => id === selectedTemplate.value)
  if (!record || job.value) return
  replaceDraft(() => {
    draft.value = { ...record }
    savedDraft.value = JSON.stringify(draft.value)
    revisionBackup.value = ''
    instruction.value = ''
    showMobileResult()
  })
}

function reviseTemplate() {
  const requirement = instruction.value.trim()
  if (job.value || !draft.value?.body.trim() || !requirement) return
  const before = draft.value.body
  runJob('revise', () => {
    let body = before
    if (/精简|压缩|简洁|删减/u.test(requirement)) {
      body = body.split('\n').map((line) => line.replace(/(?:整体上|进行适当的|适当地|尽可能地|能够很好地)/gu, '').trimEnd())
        .join('\n').replace(/\n{3,}/g, '\n\n')
    }
    const ratio = /(?:改为|增加|调整为|使用|输出|补充)\s*(横屏|竖屏)/u.exec(requirement)?.[1]
    if (ratio) {
      const ratioValue = ratio === '横屏' ? '16:9' : '9:16'
      body = body.replace(/^(?:-\s*)?(?:画面比例|画幅)\s*[:：].+$/gmu, '画面比例：' + ratioValue)
    }
    revisionBackup.value = before
    const instructions = '### 本次创作要求\n' + requirement
    const requirementSection = /(^|\n)### 本次创作要求\n[\s\S]*?(?=\n#{1,6}\s|$)/u
    body = requirementSection.test(body)
      ? body.replace(requirementSection, (_match, prefix) => prefix + instructions + '\n')
      : body.trimEnd() + '\n\n' + instructions
    draft.value.body = body.trim().slice(0, templateLimit)
    instruction.value = ''
    message.success('已更新模板正文')
  })
}

function restoreRevision() {
  draft.value.body = revisionBackup.value
  revisionBackup.value = ''
  message.success('已恢复修改前的正文')
}

function saveTemplate() {
  if (!canSave.value || job.value) return
  const record = {
    ...draft.value,
    id: draft.value.id || createAssetId('prompt-template'),
    title: draft.value.title.trim(),
    description: draft.value.description.trim(),
    body: draft.value.body.trim()
  }
  draft.value = record
  savedDraft.value = JSON.stringify(record)
  selectedTemplate.value = record.id
  emit('save-template', record)
}

function useTemplate() {
  if (draft.value?.id && !isDirty.value) emit('use-template', { ...draft.value })
}

async function copyTemplate() {
  try {
    await navigator.clipboard.writeText(draft.value.body)
    message.success('已复制模板正文')
  } catch {
    message.info('可在模板正文中选中文字并复制')
  }
}

onBeforeUnmount(() => clearInterval(jobTimer))
</script>

<style scoped>
.reverse-form,
.reverse-editor {
  display: grid;
  gap: 18px;
}

.reverse-form .prompt-field,
.reverse-editor .prompt-field { margin-bottom: 0; }

.reverse-source-input,
.reverse-body-input {
  line-height: 1.72;
  resize: vertical;
}

.reverse-count,
.reverse-optional {
  color: #726c83;
  font-size: 12px;
  font-weight: 400;
}

.reverse-count { font-variant-numeric: tabular-nums; white-space: nowrap; }
.reverse-optional { margin-inline-start: 6px; }
.reverse-error { margin: 0; color: #b63755; font-size: 12px; }
.reverse-quota { margin-block-start: -10px; }
.reverse-saved { padding-top: 16px; border-top: 1px solid #efecf5; }
.reverse-saved-controls { display: flex; align-items: center; gap: 8px; margin-top: 7px; }
.reverse-saved-controls :deep(.ant-select) { flex: 1; min-width: 0; }

.reverse-result { min-height: 570px; display: flex; flex-direction: column; scroll-margin-top: 14px; }

.reverse-empty {
  flex: 1;
  min-height: 390px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}

.reverse-empty h3 { margin: 14px 0 6px; color: #312a48; font-size: 16px; font-weight: 650; }
.reverse-empty p { margin: 0; color: #776e8a; line-height: 1.75; }
.reverse-empty-art {
  display: grid;
  position: relative;
  place-items: center;
  width: 104px;
  height: 82px;
  border-radius: 21px;
  background: linear-gradient(145deg, #faf7ff, #eee7ff);
}
.reverse-art-sheet {
  display: grid;
  width: 45px;
  height: 53px;
  margin-inline-end: 12px;
  place-items: center;
  border: 1px solid #e1d7ff;
  border-radius: 8px;
  background: #fff;
  color: #7860c7;
  font-size: 23px;
  transform: rotate(-8deg);
  box-shadow: 0 5px 15px rgb(67 38 138 / 10%);
}
.reverse-art-code {
  position: absolute;
  right: 13px;
  bottom: 12px;
  display: grid;
  width: 33px;
  height: 28px;
  place-items: center;
  border-radius: 7px;
  background: #7757e0;
  color: #fff;
  font-size: 16px;
  transform: rotate(7deg);
}

.reverse-progress { padding: 12px; border: 1px solid #ede7fc; border-radius: 10px; background: #faf7ff; }
.reverse-progress-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: #59438f; }
.reverse-progress-top span { display: inline-flex; align-items: center; gap: 7px; }
.reverse-progress :deep(.ant-progress) { margin-bottom: 0; }
.reverse-skeleton { display: grid; gap: 18px; margin-top: 6px; padding: 6px; }
.reverse-skeleton i { width: 90%; height: 9px; border-radius: 8px; background: #efebf7; }
.reverse-skeleton i:nth-child(3n) { width: 65%; }
.reverse-skeleton i:nth-child(3n + 1) { width: 45%; }

.reverse-fields-grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 12px; }
.reverse-fields-grid :deep(.ant-select) { width: 100%; }
.reverse-variables { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: -5px; color: #736985; font-size: 12px; }
.reverse-variable { padding: 3px 7px; border-radius: 5px; background: #f1ebff; color: #6047a0; }
.reverse-assist { display: grid; gap: 8px; padding: 13px; border: 1px solid #eee9f8; border-radius: 10px; background: #faf8ff; }
.reverse-assist .prompt-label :deep(.anticon) { margin-right: 4px; color: #7757e0; }
.reverse-assist-actions,
.reverse-footer-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.reverse-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.reverse-footer p { margin: 0; }

@media (max-width: 600px) {
  .reverse-result { min-height: 355px; }
  .reverse-empty { min-height: 300px; }
  .reverse-fields-grid { grid-template-columns: 1fr; }
}
</style>
