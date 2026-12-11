import { savedRef } from './assetStore'
import { personalPromptRecords } from './promptWorkspace'

export const defaultSceneDuration = 15

export const videoSceneStatusOptions = [
  { value: 'active', label: '已启用' },
  { value: 'inactive', label: '已停用' },
  { value: 'draft', label: '草稿' }
]

const sampleVideoScenes = [
  {
    id: 'scene-beauty-main',
    name: '12月美妆新品·主场景',
    status: 'draft',
    imageIds: ['material-serum', 'material-cosmetics', 'material-studio'],
    roleIds: ['1', '5'],
    promptIds: [],
    customPrompts: [],
    knowledgeId: '1',
    size: '9:16',
    duration: 30,
    keywords: ['美妆', '新品', '口播'],
    createdAt: '2026-12-08 15:30',
    updatedAt: '2026-12-08 15:30'
  },
  {
    id: 'scene-family-demo',
    name: '母婴用品种草·场景 B',
    status: 'draft',
    imageIds: ['material-interior', 'preset-2'],
    roleIds: ['3'],
    promptIds: [],
    customPrompts: [],
    knowledgeId: '2',
    size: '9:16',
    duration: 20,
    keywords: ['母婴', '种草', '场景'],
    createdAt: '2026-12-08 11:05',
    updatedAt: '2026-12-08 11:05'
  },
  {
    id: 'scene-brand-opening',
    name: '企业品牌宣传·开场',
    status: 'draft',
    imageIds: ['material-office'],
    roleIds: ['4'],
    promptIds: [],
    customPrompts: [],
    knowledgeId: '3',
    size: '16:9',
    duration: 30,
    keywords: ['企业', '品牌', '宣传'],
    createdAt: '2026-12-07 17:30',
    updatedAt: '2026-12-07 17:30'
  }
]

export const savedVideoScenes = savedRef('video-scenes', sampleVideoScenes)

// Keep existing user-edited scenes intact. Untouched examples start as drafts to be filled with personal prompts.
const legacyExamplePrompts = {
  'scene-beauty-main': ['prompt-demo-1', 'launch-opening'],
  'scene-family-demo': ['prompt-demo-3', 'daily-vignette'],
  'scene-brand-opening': ['prompt-demo-2']
}
const personalPromptIds = new Set(personalPromptRecords.value.map(({ id }) => id))
for (const scene of savedVideoScenes.value) {
  const seed = sampleVideoScenes.find(({ id }) => id === scene.id)
  const priorIds = legacyExamplePrompts[scene.id]
  if (seed && priorIds && scene.updatedAt === seed.updatedAt && scene.promptIds?.length
    && scene.promptIds.every((id, index) => id === priorIds[index])) {
    scene.promptIds = scene.promptIds.filter((id) => personalPromptIds.has(id))
    if (!scene.promptIds.length) scene.status = 'draft'
  }
}

const sceneDateFormat = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Shanghai'
})

export function sceneTimestamp() {
  return sceneDateFormat.format(new Date())
}
