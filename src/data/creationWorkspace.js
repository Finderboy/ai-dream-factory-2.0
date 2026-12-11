import { computed, ref } from 'vue'
import {
  assetKnowledgeGroups, assetMaterials, createAssetId, customAssetRoles, publicAssetRoles, savedRef
} from './assetStore'
import { describeKnowledge } from './knowledgeContext'
import { accountInfo, createTasks, scenePresets } from './mock'
import { builtInPromptTemplates } from './promptCatalog'
import { isExamplePromptId, personalPromptRecords, promptMatchesKnowledge, savedPromptTemplates } from './promptWorkspace'
import { defaultSceneDuration, savedVideoScenes, sceneTimestamp } from './sceneWorkspace'
import { videoFolders } from './videoFolders'

export const creationRatios = [
  { value: '9:16', label: '竖屏' },
  { value: '16:9', label: '横屏' }
]

export const creationModels = [
  { id: 'v3', name: '摘星万象 V3.0', resolution: '480P', points: 125 },
  { id: 'v4', name: '摘星万象 V4.0', resolution: '720P', points: 250 },
  { id: 'v5', name: '摘星万象 V5.0', resolution: '1080P', points: 425 }
]

const workspace = savedRef('video-creation', {
  batches: {},
  tasks: [],
  deletedVideoIds: [],
  videoFolderIds: {},
  spentPoints: 0
})

const clock = ref(Date.now())
const generationTime = 3000
let updateTimer

export const remainingCreationPoints = computed(() => accountInfo.points - (workspace.value.spentPoints ?? 0))

function describeMedia(asset, src) {
  return { id: asset.id, name: asset.name, src, blobId: asset.blobId, updatedAt: asset.updatedAt }
}

export function inspectCreationScene(sceneId, { requireActive = true } = {}) {
  const scene = savedVideoScenes.value.find(({ id }) => id === sceneId)
  const issues = []
  if (!scene) {
    issues.push(sceneId ? '该场景已删除，请重新选择场景。' : '请选择一个已启用的场景。')
    return { scene, images: [], roles: [], prompts: [], knowledge: null, issues }
  }
  if (requireActive && scene.status !== 'active') issues.push('请在场景列表启用该场景后再提交。')

  if (!scene.knowledgeId && scene.knowledgeMode === 'unselected') {
    issues.push('请先选择知识库或「不使用知识库」。')
  }

  const duration = scene.duration ?? defaultSceneDuration

  const imageOptions = [
    ...assetMaterials.value.filter(({ type }) => type === 'image').map((asset) => describeMedia(asset, asset.src)),
    ...scenePresets.map(({ id, name, cover, emoji }) => ({ id: `preset-${id}`, name, cover, emoji }))
  ]
  const roleOptions = [...publicAssetRoles, ...customAssetRoles.value].map((role) => describeMedia(role, role.image))
  const promptOptions = personalPromptRecords.value
  const templateIds = new Set([...builtInPromptTemplates, ...savedPromptTemplates.value].map(({ id }) => id))
  const images = (scene.imageIds || []).map((id) => imageOptions.find((item) => item.id === id)).filter(Boolean)
  const roles = (scene.roleIds || []).map((id) => roleOptions.find((item) => item.id === id)).filter(Boolean)
  const selectedPromptIds = [...new Set(scene.promptIds || [])]
  const selectedPrompts = selectedPromptIds.map((id) => promptOptions.find((item) => item.id === id && item.body?.trim())).filter(Boolean)
  const matchedPrompts = selectedPrompts.filter((prompt) => promptMatchesKnowledge(prompt, scene.knowledgeId))

  if (!images.length || images.length !== (scene.imageIds || []).length) issues.push('场景缺少参考图或选中的参考图已移除，请编辑场景。')
  if (!roles.length || roles.length !== (scene.roleIds || []).length) issues.push('场景缺少角色或选中的角色已移除，请编辑场景。')
  if (selectedPromptIds.some((id) => templateIds.has(id))) {
    issues.push('场景仍引用提示词模板，请先补全模板内容，再选用生成好的提示词。')
  } else if (selectedPromptIds.some((id) => (isExamplePromptId(id) || scene.customPrompts?.some((item) => item.id === id))
    && !selectedPrompts.some((prompt) => prompt.id === id))) {
    issues.push('场景引用了示例提示词或场景临时文案，请在编辑时改用「我的提示词」中的内容。')
  } else if (!selectedPrompts.length || selectedPrompts.length !== selectedPromptIds.length) {
    issues.push('请编辑场景，从「我的提示词」选择已保存的提示词。')
  }
  if (matchedPrompts.length !== selectedPrompts.length) {
    issues.push('有提示词与场景的知识库选项不匹配，请回到场景重新选择。')
  }
  if (!Number.isInteger(duration) || duration < 5 || duration > 60) {
    issues.push('请在场景中设置 5 至 60 秒的整数时长。')
  }

  const knowledge = describeKnowledge(assetKnowledgeGroups.value.find(({ id }) => id === scene.knowledgeId))
  if (scene.knowledgeId && !knowledge) issues.push('场景关联的知识库已移除，请重新选择或清空。')
  const promptsByBody = new Map()
  for (const prompt of matchedPrompts) {
    const body = prompt.body.trim()
    if (!promptsByBody.has(body)) promptsByBody.set(body, prompt)
  }
  return {
    scene, images, roles, knowledge, issues, duration,
    prompts: [...promptsByBody.values()].map(({ id, title, body, templateId, knowledgeId, knowledgeName, updatedAt }) => ({
      id, title, body, templateId, knowledgeId, updatedAt,
      knowledgeName: knowledgeName || assetKnowledgeGroups.value.find((group) => group.id === knowledgeId)?.name
    }))
  }
}

function allocatePrompts(prompts, count) {
  const assignments = []
  while (assignments.length < count) {
    const round = [...prompts]
    for (let index = round.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      const entry = round[index]
      round[index] = round[swapIndex]
      round[swapIndex] = entry
    }
    // Avoid a consecutive repeat at the boundary between two rounds.
    if (round.length > 1 && round[0] === assignments.at(-1)) {
      const swapIndex = 1 + Math.floor(Math.random() * (round.length - 1))
      const entry = round[0]
      round[0] = round[swapIndex]
      round[swapIndex] = entry
    }
    assignments.push(...round.slice(0, count - assignments.length))
  }
  return assignments
}

function snapshotInputs(inputs, assignedPrompts, model) {
  return {
    sceneId: inputs.scene.id,
    sceneName: inputs.scene.name,
    sceneUpdatedAt: inputs.scene.updatedAt,
    images: inputs.images,
    roles: inputs.roles,
    promptsById: Object.fromEntries(assignedPrompts.map((prompt) => [prompt.id, prompt])),
    knowledge: inputs.knowledge,
    duration: inputs.duration,
    modelName: model.name,
    resolution: model.resolution
  }
}

function makeBatchTasks(batchId, assignedPrompts, snapshot, sizes, count, model) {
  const submittedAt = Date.now()
  const time = sceneTimestamp()
  return assignedPrompts.map((prompt, index) => ({
    id: `${batchId}-${String(index + 1).padStart(2, '0')}`,
    batchId,
    promptId: prompt.id,
    name: `${snapshot.sceneName} · 视频 ${String(index + 1).padStart(2, '0')}`,
    role: snapshot.roles.map(({ name }) => name).join('、'),
    size: sizes[Math.floor(index / count)],
    duration: snapshot.duration,
    modelId: model.id,
    resolution: model.resolution,
    time,
    date: time.slice(0, 10),
    attempt: 1,
    startedAt: submittedAt + 700 + Math.min(index, 8) * 170
  }))
}

export function submitCreationBatch({ sceneId, count, sizes, modelId }) {
  const validRatios = new Set(creationRatios.map(({ value }) => value))
  const ratios = Array.isArray(sizes) ? [...new Set(sizes)] : []
  if (!ratios.length || ratios.some((size) => !validRatios.has(size))) throw new Error('请选择视频比例。')
  const totalCount = count * ratios.length
  if (!Number.isInteger(count) || count < 1 || totalCount > 50) throw new Error('一次任务最多生成 50 条视频。')
  const model = creationModels.find(({ id }) => id === modelId)
  if (!model) throw new Error('请选择生成模型。')
  const points = totalCount * model.points
  if (points > remainingCreationPoints.value) throw new Error('算力不足，请调整生成数量或模型。')

  const inputs = inspectCreationScene(sceneId)
  if (inputs.issues.length) throw new Error(inputs.issues[0])
  if (!inputs.prompts.length) throw new Error('请在场景中选择至少一条可用提示词。')

  const assignedPrompts = allocatePrompts(inputs.prompts, totalCount)
  const snapshot = snapshotInputs(inputs, assignedPrompts, model)
  const batchId = createAssetId('batch')
  const tasks = makeBatchTasks(batchId, assignedPrompts, snapshot, ratios, count, model)
  // Share one input snapshot across the videos that ran in this task.
  workspace.value = {
    batches: { ...workspace.value.batches, [batchId]: snapshot },
    tasks: [...tasks, ...workspace.value.tasks],
    deletedVideoIds: workspace.value.deletedVideoIds,
    videoFolderIds: workspace.value.videoFolderIds || {},
    spentPoints: (workspace.value.spentPoints ?? 0) + points
  }
  refreshCreationTasks()
  return { batchId, tasks }
}

function taskState(task) {
  const elapsed = clock.value - task.startedAt
  if (elapsed < 0) return { status: 'queued', progress: 0 }
  if (elapsed < generationTime) {
    return { status: 'running', progress: Math.max(5, Math.floor(elapsed / generationTime * 99)) }
  }
  if (task.demoFailure && task.attempt === 1) {
    return { status: 'failed', progress: 72, error: '示例任务渲染超时，可按原参数重试。' }
  }
  return { status: 'done', progress: 100, videoId: `video-${task.id}` }
}

const seedResultIds = { TK20261208003: 3, TK20261208004: 'video-TK20261208004' }
const seedTasks = createTasks.map((task, index) => ({
  ...task,
  planId: [1, 1, 2, 3, 1, 1][index],
  videoId: seedResultIds[task.id],
  attempt: 1,
  error: task.status === 'failed' ? '示例任务渲染超时，可重试。' : undefined
}))

function taskSnapshot(task) {
  const batch = workspace.value.batches?.[task.batchId]
  if (!batch?.promptsById) return batch
  const { promptsById, ...inputs } = batch
  return { ...inputs, size: task.size, prompt: promptsById[task.promptId] }
}

export const creationTasks = computed(() => {
  const submitted = workspace.value.tasks.map((task) => ({
    ...task,
    snapshot: taskSnapshot(task),
    error: undefined,
    videoId: undefined,
    ...taskState(task)
  }))
  const submittedIds = new Set(submitted.map(({ id }) => id))
  return [...submitted, ...seedTasks.filter(({ id }) => !submittedIds.has(id))]
})

export function refreshCreationTasks() {
  clock.value = Date.now()
  clearTimeout(updateTimer)
  if (typeof window !== 'undefined' && workspace.value.tasks.some(({ startedAt }) => clock.value < startedAt + generationTime)) {
    updateTimer = setTimeout(refreshCreationTasks, 250)
  }
}

export function retryCreationTask(id) {
  refreshCreationTasks()
  const current = creationTasks.value.find((task) => task.id === id)
  if (current?.status !== 'failed') return false

  const original = workspace.value.tasks.find((task) => task.id === id)
  const retry = {
    ...(original || seedTasks.find((task) => task.id === id)),
    attempt: current.attempt + 1,
    startedAt: Date.now() + 1100
  }
  workspace.value.tasks = [retry, ...workspace.value.tasks.filter((task) => task.id !== id)]
  refreshCreationTasks()
  return true
}

function sampleVideoFor(task) {
  const office = task.snapshot?.images?.some(({ id }) => id === 'material-office') ?? task.planId === 3
  const demo = office ? '/assets/materials/office' : '/assets/materials/studio'
  const seconds = task.duration ?? 4
  const duration = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return {
    id: task.videoId,
    title: task.name,
    kind: 'video',
    cat: '未分类',
    chapters: 1,
    size: task.size,
    duration,
    quality: task.resolution || '示例成片',
    resolution: task.resolution,
    modelId: task.modelId,
    folderId: workspace.value.videoFolderIds?.[task.videoId] ?? null,
    date: task.date || task.time.slice(0, 10),
    poster: `${demo}.webp`,
    sampleSrc: `${demo}.mp4`,
    sample: true,
    taskId: task.id,
    planId: task.planId,
    batchId: task.batchId
  }
}

export const completedCreationVideos = computed((previous) => {
  const deletedIds = new Set(workspace.value.deletedVideoIds)
  const folderIds = workspace.value.videoFolderIds || {}
  const completed = creationTasks.value.filter(({ videoId }) => typeof videoId === 'string' && !deletedIds.has(videoId))
  if (previous?.length === completed.length && previous.every((video, index) =>
    video.id === completed[index].videoId && video.folderId === (folderIds[video.id] ?? null))) return previous
  return completed.map(sampleVideoFor)
})

export const generatedVideos = computed(() => {
  const folderIds = workspace.value.videoFolderIds || {}
  return completedCreationVideos.value.filter(({ id, modelId }) => !modelId || Object.hasOwn(folderIds, id))
})

export function saveCreationVideos(videoIds, folderId = null) {
  if (folderId !== null && !videoFolders.value.some(({ id }) => id === folderId)) return false
  const completedIds = new Set(completedCreationVideos.value.map(({ id }) => id))
  if (!videoIds.length || videoIds.some((id) => !completedIds.has(id))) return false
  workspace.value.videoFolderIds = {
    ...workspace.value.videoFolderIds,
    ...Object.fromEntries(videoIds.map((id) => [id, folderId]))
  }
  return true
}

export function removeGeneratedVideo(id) {
  if (!generatedVideos.value.some((video) => video.id === id)) return false
  workspace.value.deletedVideoIds.push(id)
  return true
}

export function isCreationFileInUse(blobId) {
  return Object.values(workspace.value.batches || {}).some(({ images, roles }) =>
    images.some((image) => image.blobId === blobId) || roles.some((role) => role.blobId === blobId))
}

refreshCreationTasks()
