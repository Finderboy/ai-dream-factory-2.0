import { assetToday, createAssetId, readSavedAsset, savedRef } from './assetStore'
import { myPrompts } from './mock'
import { findPromptCategory } from './promptCatalog'

const samplePromptContent = [
  '【视频概述】竖屏 9:16，30 秒。介绍一款适合日常使用的美妆产品，风格清爽自然。\n\n【镜头安排】\n0–5 秒：近景拍摄产品开盖和取用，口播点出使用场景。\n5–22 秒：演示用量和涂抹步骤，穿插质地特写。\n22–30 秒：回到人物中景，总结可确认的产品特点。\n\n【声音与字幕】自然口播，音乐低于人声，字幕跟随口播。',
  '【视频概述】横屏 16:9，30 秒。用工作环境和实际服务流程介绍企业。\n\n【镜头安排】\n0–5 秒：门厅广角建立地点。\n5–22 秒：依次展示团队协作、流程细节和产品展示，以旁白串联。\n22–30 秒：品牌画面收尾，并提供已确认的联系渠道。\n\n【制作要求】自然光，平稳镜头，控制说明字幕长度。',
  '【视频概述】竖屏 9:16，20 秒。通过一次家庭出门收纳的小插曲展示母婴用品。\n\n【镜头安排】\n0–4 秒：人物准备出门，发现物品摆放凌乱。\n4–15 秒：用手部特写展示分类收纳过程。\n15–20 秒：环境恢复整洁，人物轻松出门。\n\n【声音与字幕】环境音为主，关键步骤用短字幕提示。'
]
export const savedPromptRecords = savedRef('prompt-records', myPrompts.map((record, index) => ({
  id: `prompt-demo-${record.id}`,
  title: record.title,
  category: record.category,
  body: samplePromptContent[index],
  updatedAt: record.updated
})))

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

export function registerPromptCompletion(mode) {
  if (mode !== 'generate' && mode !== 'reverse') return
  refreshPromptUsage()
  if (promptUsage.value[mode] < dailyPromptLimit) promptUsage.value[mode] += 1
}

function promptTimestamp() {
  return new Intl.DateTimeFormat('sv-SE', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Shanghai'
  }).format(new Date())
}

export function savePromptEntry(collection, entry, type) {
  const body = entry?.body?.trim()
  if (!body) return null
  const id = entry.id || createAssetId(type)
  const fallbackCategory = entry.category || type === 'prompt-template' ? 'custom' : ''
  const category = findPromptCategory(entry.category)?.id ?? fallbackCategory
  const record = {
    ...entry,
    id,
    category,
    title: entry.title?.trim() || (type === 'prompt' ? '未命名提示词' : '未命名模板'),
    body,
    updatedAt: promptTimestamp()
  }
  collection.value = [record, ...collection.value.filter((item) => item.id !== id)]
  return record
}
