import { savedRef } from './assetStore'

const sampleVideoScenes = [
  {
    id: 'scene-beauty-main',
    name: '12月美妆新品·主场景',
    status: 'active',
    imageIds: ['material-serum', 'material-cosmetics', 'material-studio'],
    roleIds: ['1', '5'],
    promptIds: ['prompt-demo-1', 'launch-opening'],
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
    status: 'active',
    imageIds: ['material-interior', 'preset-2'],
    roleIds: ['3'],
    promptIds: ['prompt-demo-3', 'daily-vignette'],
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
    promptIds: ['prompt-demo-2'],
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

const sceneDateFormat = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Shanghai'
})

export function sceneTimestamp() {
  return sceneDateFormat.format(new Date())
}
