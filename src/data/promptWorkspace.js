import { computed } from 'vue'
import { assetToday, createAssetId, readSavedAsset, savedRef } from './assetStore'
import { myPrompts } from './mock'
import { findPromptCategory } from './promptCatalog'

const examplePromptIds = new Set(myPrompts.map(({ id }) => `prompt-demo-${id}`))

export function isExamplePromptId(id) {
  return examplePromptIds.has(id)
}

export const savedPromptRecords = savedRef('prompt-records', [])
export const personalPromptRecords = computed(() => savedPromptRecords.value.filter(({ id, source }) =>
  source === 'manual' || source === 'generated' || !isExamplePromptId(id)))

export function promptMatchesKnowledge(prompt, knowledgeId) {
  return (prompt.knowledgeId || '') === (knowledgeId || '')
}

export const savedPromptTemplates = savedRef('prompt-templates', [])

const usageKey = 'prompt-usage'
export const dailyPromptLimit = 30

function todaysUsage() {
  return { day: assetToday(), generate: 0, reverse: 0 }
}

export const promptUsage = savedRef(usageKey, todaysUsage())

export function refreshPromptUsage() {
  const today = todaysUsage()
  const stored = readSavedAsset(usageKey, promptUsage.value)
  const current = stored.day === today.day ? stored : today
  const inMemory = promptUsage.value.day === today.day ? promptUsage.value : today
  const normalized = { ...today }
  for (const mode of ['generate', 'reverse']) {
    const counts = [current[mode], inMemory[mode]].map(Number).filter(Number.isFinite)
    normalized[mode] = Math.min(dailyPromptLimit, Math.floor(Math.max(0, ...counts)))
  }
  if (
    promptUsage.value.day !== normalized.day ||
    promptUsage.value.generate !== normalized.generate ||
    promptUsage.value.reverse !== normalized.reverse
  ) {
    promptUsage.value = normalized
  }
}

export function registerPromptCompletion(mode, count = 1) {
  if ((mode !== 'generate' && mode !== 'reverse') || !Number.isInteger(count) || count < 1) return
  refreshPromptUsage()
  promptUsage.value[mode] = Math.min(dailyPromptLimit, promptUsage.value[mode] + count)
}

function promptTimestamp() {
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Shanghai'
  }).format(new Date())
}

function normalizePromptEntry(entry, type, updatedAt) {
  const body = entry?.body?.trim()
  if (!body) return null
  const id = entry.id || createAssetId(type)
  const fallbackCategory = entry.category || type === 'prompt-template' ? 'custom' : ''
  const category = findPromptCategory(entry.category)?.id ?? fallbackCategory
  return {
    ...entry,
    id,
    category,
    title: entry.title?.trim() || (type === 'prompt' ? '未命名提示词' : '未命名模板'),
    body,
    updatedAt
  }
}

export function savePromptEntries(collection, entries, type) {
  const updatedAt = promptTimestamp()
  const records = new Map()
  for (const entry of entries) {
    const record = normalizePromptEntry(entry, type, updatedAt)
    if (record) records.set(record.id, record)
  }
  if (!records.size) return []
  const saved = [...records.values()]
  collection.value = [...saved, ...collection.value.filter(({ id }) => !records.has(id))]
  return saved
}

export function savePromptEntry(collection, entry, type) {
  return savePromptEntries(collection, [entry], type)[0] || null
}
