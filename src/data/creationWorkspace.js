import { computed, ref } from 'vue'
import {
  assetKnowledgeGroups, assetMaterials, createAssetId, customAssetRoles, publicAssetRoles, savedRef
} from './assetStore'
import { createPlans, createTasks, scenePresets } from './mock'
import { builtInPromptTemplates } from './promptCatalog'
import { isExamplePromptId, personalPromptRecords, promptMatchesKnowledge, savedPromptTemplates } from './promptWorkspace'
import { savedVideoScenes, sceneTimestamp } from './sceneWorkspace'

const seedSceneIds = ['scene-beauty-main', 'scene-family-demo', 'scene-brand-opening']
const workspace = savedRef('video-creation', {
  plans: createPlans.map(({ id, name, total }, index) => ({ id, name, total, sceneId: seedSceneIds[index], note: '' })),
  batches: {},
  tasks: [],
  deletedVideoIds: []
})

const clock = ref(Date.now())
const generationTime = 3000
let updateTimer

export const creationPlans = computed(() => workspace.value.plans)

function describeMedia(asset, src) {
  return { id: asset.id, name: asset.name, src, blobId: asset.blobId, updatedAt: asset.updatedAt }
}

function describeKnowledge(group) {
  if (!group) return null
  const { id, name, shortName, introduction, sellingPoints, productKeywords, updatedAt } = group
  return { id, name, shortName, introduction, sellingPoints, productKeywords, updatedAt }
}

export function inspectCreationScene(sceneId, { requireActive = true } = {}) {
  const scene = savedVideoScenes.value.find(({ id }) => id === sceneId)
  const issues = []
  if (!scene) {
    issues.push(sceneId ? '该场景已删除，请重新选择场景。' : '请选择一个已启用的场景。')
    return { scene, images: [], roles: [], prompts: [], knowledge: null, issues }
  }
  if (requireActive && scene.status !== 'active') issues.push('请在场景列表启用该场景后再提交。')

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
  if (!['9:16', '16:9', '1:1'].includes(scene.size) || !Number.isInteger(scene.duration) || scene.duration < 5 || scene.duration > 60) {
    issues.push('请在场景中设置视频尺寸和 5 至 60 秒的整数时长。')
  }

  const knowledge = describeKnowledge(assetKnowledgeGroups.value.find(({ id }) => id === scene.knowledgeId))
  if (scene.knowledgeId && !knowledge) issues.push('场景关联的知识库组已移除，请重新选择或清空。')
  const promptsByBody = new Map()
  for (const prompt of matchedPrompts) {
    const body = prompt.body.trim()
    if (!promptsByBody.has(body)) promptsByBody.set(body, prompt)
  }
  return {
    scene, images, roles, knowledge, issues,
    prompts: [...promptsByBody.values()].map(({ id, title, body, templateId, knowledgeId, knowledgeName, updatedAt }) => ({
      id, title, body, templateId, knowledgeId, updatedAt,
      knowledgeName: knowledgeName || assetKnowledgeGroups.value.find((group) => group.id === knowledgeId)?.name
    }))
  }
}

function isEnabledScene(sceneId) {
  return savedVideoScenes.value.some(({ id, status }) => id === sceneId && status === 'active')
}

export function createCreationPlan({ name, total, sceneId, note = '' }) {
  const trimmedName = name?.trim()
  if (!trimmedName || !Number.isInteger(total) || total < 1 || total > 500 || !isEnabledScene(sceneId)) return null
  const plan = { id: createAssetId('plan'), name: trimmedName, total, sceneId, note: note.trim() }
  workspace.value.plans.push(plan)
  return plan
}

export function bindCreationPlanScene(planId, sceneId) {
  const plan = workspace.value.plans.find(({ id }) => id === planId)
  if (!plan || !isEnabledScene(sceneId)) return false
  plan.sceneId = sceneId
  return true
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

function snapshotInputs(inputs, assignedPrompts) {
  return {
    sceneId: inputs.scene.id,
    sceneName: inputs.scene.name,
    sceneUpdatedAt: inputs.scene.updatedAt,
    images: inputs.images,
    roles: inputs.roles,
    promptsById: Object.fromEntries(assignedPrompts.map((prompt) => [prompt.id, prompt])),
    knowledge: inputs.knowledge,
    size: inputs.scene.size,
    duration: inputs.scene.duration
  }
}

function makeBatchTasks(plan, batchId, assignedPrompts, snapshot) {
  const submittedAt = Date.now()
  const time = sceneTimestamp()
  return assignedPrompts.map((prompt, index) => ({
    id: `${batchId}-${String(index + 1).padStart(2, '0')}`,
    planId: plan.id,
    batchId,
    promptId: prompt.id,
    name: `${snapshot.sceneName} · 视频 ${String(index + 1).padStart(2, '0')}`,
    role: snapshot.roles.map(({ name }) => name).join('、'),
    size: snapshot.size,
    duration: snapshot.duration,
    time,
    date: time.slice(0, 10),
    attempt: 1,
    startedAt: submittedAt + 1100 + Math.min(index, 5) * 160,
    demoFailure: index === 1
  }))
}

export function submitCreationBatch({ planId, count }) {
  const plan = workspace.value.plans.find(({ id }) => id === planId)
  if (!plan) throw new Error('请先选择创作计划。')
  if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('请输入 1 至 50 条的整数数量。')

  const inputs = inspectCreationScene(plan.sceneId)
  if (inputs.issues.length) throw new Error(inputs.issues[0])
  if (!inputs.prompts.length) throw new Error('请在场景中选择至少一条可用提示词。')

  const assignedPrompts = allocatePrompts(inputs.prompts, count)
  const snapshot = snapshotInputs(inputs, assignedPrompts)
  const batchId = createAssetId('批次')
  const tasks = makeBatchTasks(plan, batchId, assignedPrompts, snapshot)
  // Persist common scene inputs once and the assigned prompt ID per task.
  workspace.value = {
    ...workspace.value,
    tasks: [...tasks, ...workspace.value.tasks],
    batches: { ...workspace.value.batches, [batchId]: snapshot }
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
  return { ...inputs, prompt: promptsById[task.promptId] }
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
  const office = task.snapshot?.images.some(({ id }) => id === 'material-office') ?? task.planId === 3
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
    quality: '示例成片',
    date: task.date || task.time.slice(0, 10),
    poster: `${demo}.webp`,
    sampleSrc: `${demo}.mp4`,
    sample: true,
    taskId: task.id,
    planId: task.planId,
    batchId: task.batchId
  }
}

export const generatedVideos = computed((previous) => {
  const completed = creationTasks.value.filter(({ videoId }) => typeof videoId === 'string' && !workspace.value.deletedVideoIds.includes(videoId))
  if (previous?.length === completed.length && previous.every(({ id }, index) => id === completed[index].videoId)) return previous
  return completed.map(sampleVideoFor)
})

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
