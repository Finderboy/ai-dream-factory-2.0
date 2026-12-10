<template>
  <main class="asset-page prompt-page">
    <PageHeader title="AI 视频提示词" desc="用 AI 生成或手动新增提示词，也可将已有提示词反推成模板。" />

    <a-tabs v-model:activeKey="activeTab" class="prompt-tabs" :animated="false">
      <template #rightExtra>
        <div class="prompt-quota" aria-label="今日可用次数">
          <span class="quota-label">今日可用</span>
          <span>生成 <strong>{{ remaining.generate }}</strong> 次</span>
          <span>反推 <strong>{{ remaining.reverse }}</strong> 次</span>
          <a-button type="text" class="quota-refresh" aria-label="刷新次数" title="刷新次数" @click="refreshQuota">
            <template #icon><ReloadOutlined aria-hidden="true" /></template>
          </a-button>
        </div>
      </template>

      <a-tab-pane key="generate">
        <template #tab><BulbOutlined aria-hidden="true" />提示词生成</template>
        <PromptGeneratePanel
          :templates="availableTemplates"
          :remaining="remaining.generate"
          :seed="generationSeed"
          @complete="registerPromptCompletion('generate')"
          @save="saveGeneratedPrompt"
          @use="usePromptInScene"
          @reverse="openReverse"
          @manual="openManualPrompt()"
        />
      </a-tab-pane>
      <a-tab-pane key="reverse">
        <template #tab><SwapOutlined aria-hidden="true" />提示词反推</template>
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
                <a-button type="link" @click="openReverse(item)">反推模板</a-button>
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
          <a-empty v-else class="asset-empty" :description="search.trim() ? '未找到匹配的提示词' : '暂无已保存的提示词'" />
        </section>
      </a-tab-pane>
    </a-tabs>

    <PromptManualDialog
      v-model:open="manualOpen"
      :templates="availableTemplates"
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
import { builtInPromptTemplates, findPromptCategory, promptCategoryLabel } from '../data/promptCatalog'
import {
  dailyPromptLimit,
  promptUsage,
  refreshPromptUsage,
  registerPromptCompletion,
  savedPromptRecords,
  savedPromptTemplates,
  savePromptEntry
} from '../data/promptWorkspace'
import '../styles/prompts.css'

const router = useRouter()
const route = useRoute()
const activeTab = ref('generate')
watch(() => route.query.mode, (mode) => {
  activeTab.value = mode === 'reverse' ? 'reverse' : 'generate'
}, { immediate: true })
const generationSeed = ref(null)
const reverseSeed = ref(null)
const search = ref('')
const manualOpen = ref(false)
const manualEntry = ref(null)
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
  return savedPromptRecords.value.filter(({ title }) => title.toLowerCase().includes(query))
})
function promptRecordLabel(item) {
  const category = promptCategoryLabel(item.category)
  return item.source === 'manual' ? `${category} · 手动新增` : category
}

function openGeneration(entry) {
  generationSeed.value = { ...entry }
  activeTab.value = 'generate'
}

function openManualPrompt(entry = null) {
  manualEntry.value = entry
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

function saveGeneratedPrompt(entry) {
  if (savePromptEntry(savedPromptRecords, entry, 'prompt')) message.success('已保存到我的提示词')
}

function saveManualPrompt(entry) {
  const body = entry.body.trim()
  if (!body) return
  const title = body.split(/\r?\n/, 1)[0].replace(/^#{1,6}\s+/, '').trim().slice(0, 40)
  if (!savePromptEntry(savedPromptRecords, { ...manualEntry.value, ...entry, title, source: 'manual' }, 'prompt')) return
  manualOpen.value = false
  search.value = ''
  activeTab.value = 'mine'
  message.success('已保存到我的提示词')
}

function saveCustomTemplate(entry) {
  if (savePromptEntry(savedPromptTemplates, entry, 'prompt-template')) message.success('模板已保存，可在提示词生成中选用')
}

function useTemplateForGeneration(entry) {
  if (!entry?.id || !savedPromptTemplates.value.some(({ id }) => id === entry.id)) return
  openGeneration({ templateId: entry.id })
}

function usePromptInScene(entry) {
  if (!entry?.body?.trim()) return
  sessionStorage.setItem('dreamfactory_prompt', entry.body.trim())
  const knowledgeId = assetKnowledgeGroups.value.find(({ id }) => id === entry.knowledgeId)?.id
  router.push({ name: 'scene', query: { source: 'prompt', knowledge: knowledgeId } })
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
