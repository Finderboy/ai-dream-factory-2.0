<template>
  <main class="asset-page prompt-page">
    <PageHeader title="提示词智能体" desc="单条或批量生成场景提示词，也可以将已有提示词提炼为可复用模板。">
      <template v-if="fromScene" #actions>
        <a-button @click="returnToScene">
          <ArrowLeftOutlined aria-hidden="true" /> 回到场景选用
        </a-button>
      </template>
    </PageHeader>

    <a-tabs v-model:activeKey="activeTab" class="prompt-tabs" :animated="false">
      <template #rightExtra>
        <div class="prompt-quota" aria-label="今日可用次数">
          <span class="quota-label">今日可用</span>
          <span>生成 <strong>{{ remaining.generate }}</strong> 次</span>
          <span>提炼 <strong>{{ remaining.reverse }}</strong> 次</span>
          <a-button type="text" class="quota-refresh" aria-label="刷新次数" title="刷新次数" @click="refreshQuota">
            <template #icon><ReloadOutlined aria-hidden="true" /></template>
          </a-button>
        </div>
      </template>

      <a-tab-pane key="generate">
        <template #tab><BulbOutlined aria-hidden="true" />场景提示词智能体</template>
        <PromptGeneratePanel
          :templates="availableTemplates"
          :saved-prompts="personalPromptRecords"
          :remaining="remaining.generate"
          :seed="generationSeed"
          @complete="registerPromptCompletion('generate', $event)"
          @save="saveGeneratedPrompt"
          @save-batch="saveGeneratedBatch"
          @use="usePromptInScene"
          @reverse="openReverse"
          @manual="openManualPrompt()"
        />
      </a-tab-pane>
      <a-tab-pane key="reverse">
        <template #tab><SwapOutlined aria-hidden="true" />提示词提炼智能体</template>
        <PromptReversePanel
          :templates="customTemplates"
          :remaining="remaining.reverse"
          :seed="reverseSeed"
          @complete="registerPromptCompletion('reverse')"
          @save-template="saveCustomTemplate"
          @use-template="useTemplateForGeneration"
        />
      </a-tab-pane>
      <a-tab-pane key="mine">
        <template #tab><FolderOpenOutlined aria-hidden="true" />我的提示词</template>
        <section class="prompt-panel prompt-records" aria-labelledby="saved-prompt-heading">
          <header class="prompt-panel-header records-header">
            <h2 id="saved-prompt-heading">已保存的提示词</h2>
            <div class="record-toolbar">
              <a-select
                id="prompt-category-filter"
                v-model:value="categoryFilter"
                class="prompt-record-category"
                :options="categoryOptions"
                placeholder="全部分类"
                aria-label="按分类筛选提示词"
                allow-clear
              />
              <a-select
                v-model:value="knowledgeFilter"
                class="prompt-record-knowledge"
                :options="knowledgeFilterOptions"
                placeholder="全部知识库"
                aria-label="按知识库筛选提示词"
                allow-clear
              />
              <a-input
                v-model:value="search"
                class="prompt-record-search"
                placeholder="搜索提示词标题"
                aria-label="搜索提示词标题"
                allow-clear
              >
                <template #prefix><SearchOutlined aria-hidden="true" /></template>
              </a-input>
              <a-button type="primary" @click="openManualPrompt()">
                <template #icon><PlusOutlined aria-hidden="true" /></template>
                新建提示词
              </a-button>
            </div>
          </header>
          <ul v-if="filteredPrompts.length" class="prompt-record-list">
            <li v-for="item in filteredPrompts" :key="item.id">
              <div class="record-summary">
                <span class="record-icon"><FileTextOutlined aria-hidden="true" /></span>
                <div class="record-name">
                  <button type="button" @click="openPromptEditor(item)">{{ item.title }}</button>
                  <span>{{ promptRecordLabel(item) }}</span>
                </div>
              </div>
              <span class="record-time">{{ item.updatedAt }}</span>
              <div class="record-actions">
                <a-button type="link" @click="openPromptEditor(item)">编辑</a-button>
                <a-button type="link" @click="openReverse(item)">提示词提炼智能体</a-button>
                <a-button type="link" @click="usePromptInScene(item)">带入场景</a-button>
                <a-popconfirm
                  title="删除这条提示词？"
                  ok-text="确认删除"
                  cancel-text="取消"
                  :ok-button-props="{ danger: true }"
                  @confirm="removePrompt(item.id)"
                >
                  <a-button danger type="text" :aria-label="'删除提示词 ' + item.title">
                    <template #icon><DeleteOutlined aria-hidden="true" /></template>
                  </a-button>
                </a-popconfirm>
              </div>
            </li>
          </ul>
          <a-empty v-else class="asset-empty" :description="emptyPromptDescription">
            <a-space>
              <a-button v-if="hasPromptFilters" @click="clearPromptFilters">清除筛选</a-button>
              <a-button @click="openGenerationFromList">场景提示词智能体</a-button>
            </a-space>
          </a-empty>
        </section>
      </a-tab-pane>
    </a-tabs>

    <PromptManualDialog
      v-model:open="manualOpen"
      :templates="availableTemplates"
      :knowledge-options="knowledgeOptions"
      :entry="manualEntry"
      @save="saveManualPrompt"
    />
  </main>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowLeftOutlined,
  BulbOutlined,
  DeleteOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SwapOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import PromptGeneratePanel from '../components/PromptGeneratePanel.vue'
import PromptManualDialog from '../components/PromptManualDialog.vue'
import PromptReversePanel from '../components/PromptReversePanel.vue'
import { assetKnowledgeGroups } from '../data/assetStore'
import { builtInPromptTemplates, findPromptCategory, promptCategories, promptCategoryLabel } from '../data/promptCatalog'
import {
  dailyPromptLimit,
  personalPromptRecords,
  promptMatchesKnowledge,
  promptUsage,
  refreshPromptUsage,
  registerPromptCompletion,
  savedPromptRecords,
  savedPromptTemplates,
  savePromptEntry,
  savePromptEntries
} from '../data/promptWorkspace'
import '../styles/prompts.css'

const router = useRouter()
const route = useRoute()
const activeTab = ref('generate')
const generationSeed = ref(null)
const reverseSeed = ref(null)
const search = ref('')
const categoryFilter = ref()
const knowledgeFilter = ref()
const categoryOptions = promptCategories.map(({ id, label }) => ({ value: id, label }))
const unlinkedFilter = '__unlinked__'
const manualOpen = ref(false)
const manualEntry = ref(null)
const originScene = computed(() => typeof route.query.scene === 'string' ? route.query.scene : undefined)
const fromScene = computed(() => Boolean(originScene.value) || route.query.from === 'scene')
const knowledgeById = computed(() => new Map(assetKnowledgeGroups.value.map((group) => [group.id, group])))
const knowledgeOptions = computed(() => assetKnowledgeGroups.value.map(({ id, name }) => ({ value: id, label: name })))
const knowledgeFilterOptions = computed(() => [
  ...knowledgeOptions.value,
  { value: unlinkedFilter, label: '未关联知识库' }
])
const customTemplates = computed(() => savedPromptTemplates.value.map((template) => ({
  ...template,
  category: findPromptCategory(template.category)?.id ?? 'custom'
})))
const availableTemplates = computed(() => [...builtInPromptTemplates, ...customTemplates.value])
const remaining = computed(() => ({
  generate: dailyPromptLimit - promptUsage.value.generate,
  reverse: dailyPromptLimit - promptUsage.value.reverse
}))
const filteredPrompts = computed(() => {
  const query = search.value.trim().toLowerCase()
  const filter = knowledgeFilter.value
  const category = categoryFilter.value
  return personalPromptRecords.value.filter((item) => {
    const matchesKnowledge = !filter || promptMatchesKnowledge(item, filter === unlinkedFilter ? undefined : filter)
    const itemCategory = findPromptCategory(item.category)?.id ?? 'custom'
    return matchesKnowledge && (!category || itemCategory === category) && item.title.toLowerCase().includes(query)
  })
})
const hasPromptFilters = computed(() => Boolean(search.value.trim() || categoryFilter.value || knowledgeFilter.value))
const emptyPromptDescription = computed(() => hasPromptFilters.value ? '未找到匹配的提示词' : '暂无已保存的提示词')

watch([
  () => route.query.mode, () => route.query.template, () => route.query.knowledge,
  () => route.query.generate, originScene
], ([mode, templateId, knowledgeId, generate]) => {
  if (route.name !== 'prompt') return
  if (mode === 'mine') {
    knowledgeFilter.value = knowledgeById.value.has(knowledgeId) ? knowledgeId : undefined
    activeTab.value = 'mine'
    return
  }
  if (mode === 'reverse') {
    activeTab.value = 'reverse'
    return
  }
  const knownTemplate = availableTemplates.value.some(({ id }) => id === templateId)
  const knownKnowledge = knowledgeById.value.has(knowledgeId)
  if (generate === 'batch' || knownTemplate || knownKnowledge) {
    openGeneration({
      templateId: knownTemplate ? templateId : undefined,
      knowledgeId: knownKnowledge ? knowledgeId : undefined,
      mode: generate === 'batch' ? 'batch' : 'single'
    })
  } else {
    activeTab.value = 'generate'
  }
}, { immediate: true })

function promptRecordLabel(item) {
  const source = item.source === 'manual' ? '手动新增' : 'AI 生成'
  const knowledgeGroup = knowledgeById.value.get(item.knowledgeId)
  const knowledge = item.knowledgeId
    ? knowledgeGroup?.name || `${item.knowledgeName || '知识库'}（已移除）`
    : '未关联知识库'
  return `${promptCategoryLabel(item.category)} · ${source} · ${knowledge}`
}

function openGeneration(entry) {
  generationSeed.value = { ...entry }
  activeTab.value = 'generate'
}

function openGenerationFromList() {
  const knowledge = knowledgeById.value.get(knowledgeFilter.value)
  if (knowledge) openGeneration({ knowledgeId: knowledge.id, mode: 'batch' })
  else activeTab.value = 'generate'
}

function clearPromptFilters() {
  search.value = ''
  categoryFilter.value = undefined
  knowledgeFilter.value = undefined
}

function openManualPrompt(entry = null) {
  const knowledge = knowledgeById.value.get(knowledgeFilter.value || route.query.knowledge)
  manualEntry.value = entry || {
    category: activeTab.value === 'mine' ? categoryFilter.value : undefined,
    knowledgeId: knowledge?.id,
    knowledgeName: knowledge?.name
  }
  manualOpen.value = true
}

function openPromptEditor(entry) {
  if (entry.source === 'manual') openManualPrompt(entry)
  else openGeneration(entry)
}

function openReverse(entry) {
  reverseSeed.value = { title: entry?.title, body: entry?.body }
  activeTab.value = 'reverse'
}

function generatedRecord(entry) {
  const knowledgeName = entry.knowledgeName || knowledgeById.value.get(entry.knowledgeId)?.name
  return { ...entry, knowledgeName, source: 'generated' }
}

function saveGeneratedPrompt(entry) {
  const saved = savePromptEntry(savedPromptRecords, generatedRecord(entry), 'prompt')
  if (saved) message.success('已保存到我的提示词')
  return saved
}

function saveGeneratedBatch(entries) {
  const saved = savePromptEntries(savedPromptRecords, entries.map(generatedRecord), 'prompt')
  if (saved.length) message.success(`已保存 ${saved.length} 条到我的提示词`)
}

function saveManualPrompt(entry) {
  const body = entry.body.trim()
  if (!body) return
  const title = body.split(/\r?\n/, 1)[0].replace(/^#{1,6}\s+/, '').trim().slice(0, 40)
  if (!savePromptEntry(savedPromptRecords, { ...manualEntry.value, ...entry, title, source: 'manual' }, 'prompt')) return
  manualOpen.value = false
  search.value = ''
  if (knowledgeFilter.value) knowledgeFilter.value = entry.knowledgeId || unlinkedFilter
  if (categoryFilter.value) categoryFilter.value = entry.category
  activeTab.value = 'mine'
  message.success('已保存到我的提示词')
}

function saveCustomTemplate(entry) {
  if (savePromptEntry(savedPromptTemplates, entry, 'prompt-template')) message.success('模板已保存，可在场景提示词智能体中选用')
}

function useTemplateForGeneration(entry) {
  if (!entry?.id || !savedPromptTemplates.value.some(({ id }) => id === entry.id)) return
  openGeneration({ templateId: entry.id })
}

function usePromptInScene(entry) {
  const body = entry?.body?.trim()
  if (!body) return

  const saved = personalPromptRecords.value.find((item) => item.id === entry.id && item.body?.trim() === body)
    || saveGeneratedPrompt(entry)
  if (!saved) return
  router.push({ name: 'scene', query: { source: 'prompt', prompt: saved.id, edit: originScene.value } })
}

function returnToScene() {
  router.push({ name: 'scene', query: { edit: originScene.value, step: 'prompts' } })
}

function removePrompt(id) {
  savedPromptRecords.value = savedPromptRecords.value.filter((entry) => entry.id !== id)
  message.success('提示词已删除')
}

function refreshQuota() {
  refreshPromptUsage()
  message.success('今日次数已刷新')
}

function syncQuota(event) {
  if (event.key === 'dreamfactory-assets:prompt-usage') refreshPromptUsage()
}

let quotaTimer
onMounted(() => {
  refreshPromptUsage()
  quotaTimer = window.setInterval(refreshPromptUsage, 30_000)
  window.addEventListener('storage', syncQuota)
})
onUnmounted(() => {
  window.clearInterval(quotaTimer)
  window.removeEventListener('storage', syncQuota)
})
</script>

<style scoped>
.record-toolbar { flex-wrap: wrap; justify-content: flex-end; }
.record-toolbar .prompt-record-category { width: 190px; }
.record-toolbar .prompt-record-knowledge { width: 176px; }
</style>
