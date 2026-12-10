<template>
  <div class="page">
    <PageHeader title="批量创作" tag="创作输入" tag-color="#ff7a9c"
      desc="按已启用的场景配置提交任务，在创作队列和创作记录中查看进度。" />

    <div class="plan-strip">
      <div class="ps-left">
        <label for="batch-current-plan" class="ps-label">当前计划</label>
        <a-select id="batch-current-plan" :value="currentPlanId" :options="planOptions"
          placeholder="请选择创作计划" style="width: 260px" @change="selectPlan" />
        <a-tag v-if="currentPlan" :color="planComplete ? 'success' : 'processing'" class="ps-status">
          {{ planComplete ? '已完成' : '进行中' }}
        </a-tag>
      </div>
      <div class="ps-right">
        <template v-if="currentPlan">
          <span class="ps-progress-text">{{ completedCount }} / {{ currentPlan.total }} 条已完成</span>
          <a-progress :percent="planPercent" :show-info="false" stroke-color="#7c5cff" style="width: 150px" />
        </template>
        <a-button type="primary" @click="openNewPlan()"><PlusOutlined /> 新建计划</a-button>
      </div>
    </div>

    <a-alert v-if="unavailableRouteScene" type="warning" show-icon class="route-alert"
      message="带入的场景已停用或删除，请选择创作计划并确认场景配置。" />

    <a-row :gutter="16">
      <a-col :span="9">
        <section class="create-card">
          <div class="section-heading">
            <h3>发起批量创作</h3>
          </div>

          <template v-if="currentPlan">
            <div class="field">
              <label for="batch-scene">场景配置</label>
              <a-select id="batch-scene" :value="sceneInput.scene?.status === 'active' ? currentPlan.sceneId : undefined"
                :options="sceneOptions" placeholder="选择已启用的场景" style="width: 100%" @change="selectScene" />
              <router-link class="scene-edit" :to="sceneEditor">
                {{ sceneInput.scene ? '编辑场景配置' : '前往场景列表' }} <ArrowRightOutlined />
              </router-link>
            </div>

            <a-alert v-if="sceneInput.issues.length" type="warning" show-icon class="input-alert" message="请检查场景配置">
              <template #description>
                <ul class="scene-issues">
                  <li v-for="issue in sceneInput.issues" :key="issue">{{ issue }}</li>
                </ul>
              </template>
            </a-alert>

            <template v-if="sceneInput.scene">
              <dl class="scene-summary">
                <div><dt>参考图</dt><dd>{{ imageNames || '未选择' }}</dd></div>
                <div><dt>角色</dt><dd>{{ roleNames || '未选择' }}</dd></div>
                <div><dt>知识库组</dt><dd>{{ knowledgeName }}</dd></div>
                <div><dt>尺寸与时长</dt><dd>{{ sceneInput.scene.size }} · {{ sceneInput.scene.duration }} 秒</dd></div>
              </dl>
              <div v-if="promptCount" class="field prompt-pool">
                <div class="prompt-pool-heading">
                  <h4>场景提示词</h4>
                  <span class="prompt-pool-count">{{ promptCount }} 条可用</span>
                </div>
                <p v-if="promptCount > 1" class="field-hint prompt-rule">
                  每条视频随机分配一条提示词，用完一轮后重新打乱。
                </p>
                <p v-else class="field-hint prompt-rule">本批视频使用场景中的这一条提示词。</p>
                <details class="prompt-preview">
                  <summary>查看场景提示词</summary>
                  <ul>
                    <li v-for="prompt in sceneInput.prompts" :key="prompt.id">
                      <details>
                        <summary>{{ prompt.title }}</summary>
                        <p>{{ prompt.body }}</p>
                      </details>
                    </li>
                  </ul>
                </details>
              </div>
            </template>

            <div class="form-divider" />
            <div class="field">
              <label for="batch-count">创作数量</label>
              <a-input-number id="batch-count" v-model:value="batchCount" :min="1" :max="50" :precision="0"
                :disabled="!sceneInput.scene" style="width: 100%" addon-after="条" />
              <div class="field-hint">一次最多 50 条。</div>
            </div>

            <div class="total-cost">
              <div><span>预计算力（演示）</span><small>{{ demoCostPerVideo }} 点 / 条</small></div>
              <strong>{{ (validBatchCount ? batchCount * demoCostPerVideo : 0).toLocaleString() }} 点</strong>
            </div>

            <a-button type="primary" block size="large" :disabled="!canSubmit" @click="submitConfirmOpen = true">
              <ThunderboltOutlined /> 开始批量创作
            </a-button>
          </template>
          <a-empty v-else :image="emptyImage" description="选择或新建计划后开始创作" />
        </section>
      </a-col>

      <a-col :span="15">
        <section class="queue-card">
          <div class="section-heading">
            <h3>创作队列</h3>
            <div class="queue-actions">
              <a-tag color="processing">{{ runningCount }} 创作中</a-tag>
              <a-tag>{{ queuedCount }} 排队中</a-tag>
              <a-button size="small" @click="refreshCreationTasks()"><ReloadOutlined /> 刷新</a-button>
            </div>
          </div>
          <div v-if="planTasks.length" class="queue-list">
            <div v-for="task in planTasks" :key="task.id" class="task-row">
              <div class="task-icon"><VideoCameraOutlined /></div>
              <div class="task-main">
                <router-link class="task-title" :to="{ name: 'records', query: { focus: task.id } }">{{ task.name }}</router-link>
                <div class="task-meta">
                  {{ task.role || '未指定角色' }} · {{ task.size }}<template v-if="task.duration"> · {{ task.duration }} 秒</template> · {{ task.time }}
                </div>
                <div v-if="task.snapshot?.prompt" class="task-prompt">
                  <span>提示词</span>
                  <span class="task-prompt-title" :title="task.snapshot.prompt.title">{{ task.snapshot.prompt.title }}</span>
                </div>
                <div class="task-id">{{ task.id }}</div>
                <a-progress v-if="task.status === 'running'" :percent="task.progress" :stroke-width="6"
                  stroke-color="#7c5cff" :show-info="false" class="task-progress" />
                <p v-if="task.status === 'failed' && task.error" class="task-error">{{ task.error }}</p>
              </div>
              <div class="task-status">
                <a-tag :color="taskStatusMap[task.status].color">{{ taskStatusMap[task.status].text }}</a-tag>
                <span v-if="task.status === 'running'" class="task-percent">{{ task.progress }}%</span>
                <router-link v-if="task.status === 'done' && hasVideo(task.videoId)"
                  :to="{ name: 'videos', query: { focus: String(task.videoId) } }">
                  查看成片
                </router-link>
                <span v-else-if="task.status === 'done' && task.videoId" class="task-result-unavailable">成片已移除</span>
                <a-button v-if="task.status === 'failed'" type="link" size="small" @click="retryTask(task.id)">重试</a-button>
              </div>
            </div>
          </div>
          <a-empty v-else :image="emptyImage" description="当前计划暂无创作任务" />
          <div class="queue-foot">
            <router-link v-if="latestBatchId" :to="{ name: 'records', query: { batch: latestBatchId } }">查看本批创作记录</router-link>
            <router-link :to="{ name: 'records' }">查看全部创作记录 <ArrowRightOutlined /></router-link>
          </div>
        </section>
      </a-col>
    </a-row>

    <a-modal v-model:open="newPlanVisible" title="新建创作计划" ok-text="创建计划" cancel-text="取消"
      :ok-button-props="{ disabled: !newPlan.name.trim() || !newPlan.sceneId || !validPlanTotal }" @ok="savePlan">
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }" class="plan-form">
        <a-form-item label="计划名称" html-for="new-plan-name" required>
          <a-input id="new-plan-name" v-model:value="newPlan.name" placeholder="例如：新品推广计划" />
        </a-form-item>
        <a-form-item label="目标数量" html-for="new-plan-total" required>
          <a-input-number id="new-plan-total" v-model:value="newPlan.total" :min="1" :max="500" :precision="0" addon-after="条" />
        </a-form-item>
        <a-form-item label="场景配置" html-for="new-plan-scene" required>
          <a-select id="new-plan-scene" v-model:value="newPlan.sceneId" :options="sceneOptions" placeholder="选择已启用的场景" />
          <router-link v-if="!sceneOptions.length" class="scene-edit" :to="{ name: 'scene', query: { tab: 'list' } }">
            前往场景列表 <ArrowRightOutlined />
          </router-link>
        </a-form-item>
        <a-form-item label="备注" html-for="new-plan-note">
          <a-textarea id="new-plan-note" v-model:value="newPlan.note" :rows="2" placeholder="可选" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal v-model:open="submitConfirmOpen" title="确认批量创作" :ok-text="'提交 ' + batchCount + ' 条任务'"
      cancel-text="返回核对" :ok-button-props="{ disabled: !canSubmit }" @ok="startBatch">
      <p class="confirm-note">本批任务使用以下配置，提交后可在创作记录中查看当时的输入。</p>
      <dl v-if="sceneInput.scene" class="scene-summary">
        <div><dt>创作计划</dt><dd>{{ currentPlan?.name }}</dd></div>
        <div><dt>场景</dt><dd>{{ sceneInput.scene.name }}</dd></div>
        <div><dt>参考图</dt><dd>{{ imageNames }}</dd></div>
        <div><dt>角色</dt><dd>{{ roleNames }}</dd></div>
        <div><dt>场景提示词</dt><dd>{{ promptCount }} 条可用</dd></div>
        <div><dt>知识库组</dt><dd>{{ knowledgeName }}</dd></div>
        <div><dt>尺寸与时长</dt><dd>{{ sceneInput.scene.size }} · {{ sceneInput.scene.duration }} 秒</dd></div>
      </dl>
      <p v-if="promptAllocationSummary" class="prompt-allocation-summary">{{ promptAllocationSummary }}</p>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Empty, message } from 'ant-design-vue'
import { ArrowRightOutlined, PlusOutlined, ReloadOutlined, ThunderboltOutlined, VideoCameraOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import {
  bindCreationPlanScene, createCreationPlan, creationPlans, creationTasks, generatedVideos, inspectCreationScene,
  refreshCreationTasks, retryCreationTask, submitCreationBatch
} from '../data/creationWorkspace'
import { taskStatusMap } from '../data/mock'
import { savedVideoScenes } from '../data/sceneWorkspace'

const demoCostPerVideo = 380
const emptyImage = Empty.PRESENTED_IMAGE_SIMPLE
const route = useRoute()
const router = useRouter()
const currentPlanId = ref()
const batchCount = ref(6)
const newPlanVisible = ref(false)
const submitConfirmOpen = ref(false)
const newPlan = reactive({ name: '', total: 20, sceneId: undefined, note: '' })

const planOptions = computed(() => creationPlans.value.map(({ id, name }) => ({ value: id, label: name })))
const currentPlan = computed(() => creationPlans.value.find(({ id }) => id === currentPlanId.value))
const enabledScenes = computed(() => savedVideoScenes.value.filter(({ status }) => status === 'active'))
const sceneOptions = computed(() => enabledScenes.value.map(({ id, name }) => ({ value: id, label: name })))
const sceneInput = computed(() => inspectCreationScene(currentPlan.value?.sceneId))
const unavailableRouteScene = computed(() => typeof route.query.scene === 'string'
  && !enabledScenes.value.some(({ id }) => id === route.query.scene))
const sceneEditor = computed(() => ({
  name: 'scene',
  query: sceneInput.value.scene ? { edit: sceneInput.value.scene.id } : { tab: 'list' }
}))

const imageNames = computed(() => sceneInput.value.images.map(({ name }) => name).join('、'))
const roleNames = computed(() => sceneInput.value.roles.map(({ name }) => name).join('、'))
const promptCount = computed(() => sceneInput.value.prompts.length)
const knowledgeName = computed(() => sceneInput.value.knowledge?.name ||
  (sceneInput.value.scene?.knowledgeId ? '已移除的知识库组' : '不使用知识库'))

const planTasks = computed(() => creationTasks.value.filter(({ planId }) => planId === currentPlanId.value))
const generatedVideoIds = computed(() => new Set(generatedVideos.value.map(({ id }) => id)))
const hasVideo = (id) => typeof id === 'number' || generatedVideoIds.value.has(id)
const latestBatchId = computed(() => planTasks.value.find(({ batchId }) => batchId)?.batchId)
const runningCount = computed(() => planTasks.value.filter(({ status }) => status === 'running').length)
const queuedCount = computed(() => planTasks.value.filter(({ status }) => status === 'queued').length)
const completedCount = computed(() => planTasks.value.filter(({ status }) => status === 'done').length)
const planPercent = computed(() => Math.min(100, Math.floor(completedCount.value / (currentPlan.value?.total || 1) * 100)))
const planComplete = computed(() => Boolean(currentPlan.value && completedCount.value >= currentPlan.value.total))

const validPlanTotal = computed(() => Number.isInteger(newPlan.total) && newPlan.total >= 1 && newPlan.total <= 500)
const validBatchCount = computed(() => Number.isInteger(batchCount.value) && batchCount.value >= 1 && batchCount.value <= 50)
const canSubmit = computed(() => Boolean(currentPlan.value && promptCount.value && validBatchCount.value
  && !sceneInput.value.issues.length))

const promptAllocationSummary = computed(() => {
  if (!validBatchCount.value || !promptCount.value) return ''
  const count = batchCount.value
  const available = promptCount.value
  if (available === 1) return `本批 ${count} 条视频使用场景中的同一条提示词。`
  if (count === 1) return '从场景提示词中随机抽取 1 条。'
  if (count <= available) return `${count} 条视频将使用 ${count} 条不同的提示词。`

  const minUsage = Math.floor(count / available)
  const maxUsage = Math.ceil(count / available)
  const usageRange = minUsage === maxUsage ? minUsage : `${minUsage}–${maxUsage}`
  return `${available} 条提示词随机轮用，每条分配 ${usageRange} 条视频。`
})

function openNewPlan(sceneId = sceneInput.value.scene?.id) {
  const scene = enabledScenes.value.find(({ id }) => id === sceneId)
  Object.assign(newPlan, { name: '', total: 20, sceneId: scene?.id, note: '' })
  newPlanVisible.value = true
}

function selectPlan(id) {
  currentPlanId.value = id
  router.replace({ name: 'batch', query: { plan: String(id) } })
}

watch([() => route.query.scene, () => route.query.plan], ([sceneId, planId]) => {
  if (route.name !== 'batch') return
  if (typeof sceneId === 'string') {
    const matching = creationPlans.value.find((plan) => plan.sceneId === sceneId)
    currentPlanId.value = unavailableRouteScene.value ? undefined : matching?.id
    if (!unavailableRouteScene.value && !matching) openNewPlan(sceneId)
    return
  }
  const matching = creationPlans.value.find(({ id }) => String(id) === planId)
  currentPlanId.value = matching?.id ?? creationPlans.value[0]?.id
}, { immediate: true })

watch([currentPlanId, () => currentPlan.value?.sceneId], () => {
  submitConfirmOpen.value = false
})

function selectScene(sceneId) {
  const planId = currentPlanId.value
  if (!bindCreationPlanScene(planId, sceneId)) {
    message.warning('所选场景无法使用，请选择已启用的场景')
    return
  }
  if (route.query.scene) selectPlan(planId)
}

function savePlan() {
  if (!validPlanTotal.value) return
  const plan = createCreationPlan({ ...newPlan, name: newPlan.name.trim(), note: newPlan.note.trim() })
  if (!plan) {
    message.warning('请填写计划名称并选择已启用的场景')
    return
  }
  newPlanVisible.value = false
  selectPlan(plan.id)
  message.success('创作计划已创建')
}

function startBatch() {
  if (!canSubmit.value || !submitConfirmOpen.value) return
  try {
    const batch = submitCreationBatch({
      planId: currentPlanId.value,
      count: batchCount.value
    })
    submitConfirmOpen.value = false
    message.success(`已提交 ${batch.tasks.length} 条创作任务`)
  } catch (error) {
    message.warning(error.message)
  }
}

function retryTask(id) {
  if (retryCreationTask(id)) message.success('已按原配置重新排队')
  else message.warning('此任务暂时无法重试')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.plan-strip { display: flex; justify-content: space-between; gap: 16px; padding: 14px 18px; border: 1px solid var(--border); border-radius: 12px; background: #fff; margin-bottom: 16px; }
.ps-left, .ps-right { display: flex; align-items: center; gap: 12px; }
.ps-label, .ps-progress-text { color: var(--text-sub); font-size: 12px; white-space: nowrap; }
.ps-status { margin: 0; }
.route-alert { margin-bottom: 16px; }

.create-card, .queue-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.section-heading { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
.section-heading h3 { margin: 0; font-size: 16px; font-weight: 700; }
.field { margin-bottom: 14px; }
.field label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.field-hint { color: var(--text-sub); font-size: 12px; margin-top: 6px; }
.scene-edit { display: inline-block; margin-top: 6px; font-size: 12px; }
.input-alert { margin-bottom: 12px; }
.scene-issues { margin: 6px 0 0; padding-left: 17px; }
.scene-summary { display: grid; gap: 7px; margin: 0 0 14px; padding: 12px 14px; background: #faf8ff; border: 1px solid #efe9ff; border-radius: 8px; }
.scene-summary div { display: grid; grid-template-columns: 5.5em minmax(0, 1fr); gap: 12px; font-size: 12px; }
.scene-summary dt { color: var(--text-sub); }
.scene-summary dd { margin: 0; color: var(--text-main); font-weight: 500; text-align: right; overflow-wrap: anywhere; }
.prompt-pool-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.prompt-pool-heading h4 { margin: 0; font-size: 13px; font-weight: 600; }
.prompt-pool-count, .prompt-allocation-summary { font-size: 12px; color: var(--primary-deep); }
.prompt-rule { margin-bottom: 0; }
.prompt-preview { font-size: 12px; margin-top: 6px; }
.prompt-preview summary { color: var(--primary-deep); cursor: pointer; width: fit-content; overflow-wrap: anywhere; }
.prompt-preview ul { margin: 6px 0 0; max-height: 200px; overflow: auto; padding-inline-start: 1.25em; }
.prompt-preview li + li { margin-top: 4px; }
.prompt-preview p { max-height: 180px; overflow: auto; margin: 6px 0 0; padding: 10px; border: 1px solid var(--border); border-radius: 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
.prompt-allocation-summary { margin: 0; }
.form-divider { height: 1px; background: var(--border); margin: 14px 0; }
.total-cost { display: flex; align-items: center; justify-content: space-between; background: #fff8f0; border: 1px solid #ffe2bf; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; font-size: 12px; }
.total-cost small { display: block; color: var(--text-sub); }
.total-cost strong { color: #a74e18; font-size: 16px; white-space: nowrap; }

.queue-actions { display: flex; align-items: center; gap: 6px; }
.queue-actions :deep(.ant-tag), .task-status :deep(.ant-tag) { margin-inline-end: 0; }
.queue-list { display: flex; flex-direction: column; gap: 8px; max-height: 590px; overflow-y: auto; }
.task-row { display: flex; align-items: center; gap: 12px; border: 1px solid var(--border); border-radius: 9px; padding: 10px 12px; }
.task-icon { width: 36px; height: 36px; border-radius: 8px; background: #f3efff; color: var(--primary-deep); display: grid; place-items: center; font-size: 16px; flex-shrink: 0; }
.task-main { flex: 1; min-width: 0; }
.task-title { color: var(--text-main); font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
.task-title:hover { color: var(--primary-deep); }
.task-meta { font-size: 11px; color: var(--text-sub); margin-top: 3px; }
.task-prompt { display: flex; gap: 6px; color: var(--text-sub); font-size: 11px; margin-top: 3px; }
.task-prompt > span:first-child { flex-shrink: 0; }
.task-prompt-title { color: var(--text-main); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.task-id { font-size: 10px; color: var(--text-sub); margin-top: 3px; overflow-wrap: anywhere; }
.task-progress { max-width: 260px; }
.task-status { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: 12px; flex-shrink: 0; }
.task-status :deep(.ant-btn) { height: auto; padding: 0; }
.task-percent { font-size: 11px; color: var(--primary-deep); }
.task-result-unavailable { font-size: 11px; color: var(--text-sub); }
.task-error { color: #ad3240; font-size: 11px; margin: 4px 0 0; }
.queue-foot { display: flex; justify-content: flex-end; gap: 16px; margin-top: 14px; font-size: 12px; }
.plan-form { margin-top: 16px; }
.confirm-note { color: var(--text-sub); margin: 0 0 12px; }
</style>
