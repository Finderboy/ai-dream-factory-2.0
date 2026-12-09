<template>
  <div class="page">
    <PageHeader title="批量创作" tag="创作输入" tag-color="#ff7a9c"
      desc="匹配或新建创作计划，按场景配置批量生成视频；系统按算力扣除并实时展示创作进度。" />

    <!-- 计划概览 -->
    <div class="plan-strip">
      <div class="ps-left">
        <span class="ps-label">当前计划</span>
        <a-select v-model:value="currentPlanId" style="width: 260px">
          <a-select-option v-for="p in plans" :key="p.id" :value="p.id">{{ p.name }}</a-select-option>
        </a-select>
        <a-tag :color="currentPlan?.status === '已完成' ? 'success' : 'processing'" class="ps-status">{{ currentPlan?.status }}</a-tag>
      </div>
      <div class="ps-right">
        <span class="ps-progress-text">{{ currentPlan?.done }} / {{ currentPlan?.total }} 条</span>
        <a-progress :percent="planPercent" :showInfo="false" strokeColor="#7c5cff" style="width: 180px" />
        <a-button type="primary" @click="newPlanVisible = true"><PlusOutlined /> 新建计划</a-button>
      </div>
    </div>

    <a-row :gutter="16">
      <!-- 左侧：发起批量创作 -->
      <a-col :span="9">
        <div class="create-card">
          <div class="cc-head"><h3>发起批量创作</h3><span class="cc-sub">基于场景配置生成</span></div>

          <div class="scene-summary">
            <div v-if="activeScene" class="ss-row"><span>场景</span><span class="ss-val" :title="activeScene.name">{{ activeScene.name }}</span></div>
            <div class="ss-row"><span>提示词</span><span class="ss-val" :title="sceneSummary.prompt">{{ sceneSummary.prompt }}</span></div>
            <div class="ss-row"><span>角色</span><span class="ss-val" :title="sceneSummary.role">{{ sceneSummary.role }}</span></div>
            <div class="ss-row"><span>尺寸</span><span class="ss-val">{{ sceneSummary.size }}</span></div>
            <div class="ss-row"><span>时长</span><span class="ss-val">{{ sceneSummary.duration }} 秒</span></div>
          </div>
          <a-button type="link" size="small" class="ss-edit" @click="editScene">编辑场景配置 <ArrowRightOutlined /></a-button>

          <div class="form-divider" />

          <div class="field">
            <label>创作数量</label>
            <a-input-number v-model:value="batchCount" :min="1" :max="50" style="width: 100%" addon-after="条" />
            <div class="field-hint">一次最多 50 条</div>
          </div>

          <div class="field">
            <label>单条消耗算力</label>
            <div class="cost-line"><ThunderboltOutlined /> 380 点 / 条</div>
          </div>

          <div class="total-cost">
            <span>本次预计消耗</span>
            <strong>{{ (batchCount * 380).toLocaleString() }} 点</strong>
          </div>

          <a-button type="primary" block size="large" :loading="starting" @click="startBatch">
            <ThunderboltOutlined /> 开始批量创作
          </a-button>
          <div class="cc-tip"><InfoCircleOutlined /> 创作任务将进入下方队列，按算力顺序执行</div>
        </div>
      </a-col>

      <!-- 右侧：任务队列 -->
      <a-col :span="15">
        <div class="queue-card">
          <div class="queue-head">
            <h3>创作队列</h3>
            <div class="qh-right">
              <a-tag color="processing">{{ runningCount }} 创作中</a-tag>
              <a-tag>{{ queuedCount }} 排队中</a-tag>
              <a-button size="small" @click="refresh"><ReloadOutlined /> 刷新</a-button>
            </div>
          </div>
          <div class="queue-list">
            <div v-for="t in tasks" :key="t.id" class="task-row">
              <div class="tr-icon">🎬</div>
              <div class="tr-main">
                <div class="tr-title">{{ t.name }}</div>
                <div class="tr-meta">{{ t.id }} · {{ t.role }} · {{ t.size }}<template v-if="t.duration"> · {{ t.duration }} 秒</template> · {{ t.time }}</div>
                <a-progress v-if="t.status === 'running'" :percent="t.progress" :strokeWidth="6" strokeColor="#7c5cff" :showInfo="false" class="tr-progress" />
              </div>
              <div class="tr-right">
                <a-tag :color="taskStatusMap[t.status].color">{{ taskStatusMap[t.status].text }}</a-tag>
                <span v-if="t.status === 'running'" class="tr-pct">{{ t.progress }}%</span>
                <a-button v-if="t.status === 'done'" type="link" size="small" @click="$router.push('/videos')">查看成片</a-button>
              </div>
            </div>
          </div>
          <div class="queue-foot">
            <a @click="$router.push('/records')">查看全部创作记录 &gt;</a>
          </div>
        </div>
      </a-col>
    </a-row>

    <!-- 新建计划弹窗 -->
    <a-modal v-model:open="newPlanVisible" title="新建创作计划" ok-text="创建计划" cancel-text="取消" @ok="createPlan">
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }" class="plan-form">
        <a-form-item label="计划名称"><a-input v-model:value="newPlan.name" placeholder="例如：双十二产品推广计划" /></a-form-item>
        <a-form-item label="视频数量"><a-input-number v-model:value="newPlan.total" :min="1" :max="500" style="width: 100%" /></a-form-item>
        <a-form-item label="场景配置"><a-select v-model:value="newPlan.scene" style="width: 100%">
          <a-select-option value="美妆口播场景">美妆口播场景</a-select-option>
          <a-select-option value="母婴种草场景">母婴种草场景</a-select-option>
          <a-select-option value="品牌宣传场景">品牌宣传场景</a-select-option>
        </a-select></a-form-item>
        <a-form-item label="备注"><a-textarea v-model:value="newPlan.note" :rows="2" placeholder="可选" /></a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  PlusOutlined, ArrowRightOutlined, ThunderboltOutlined,
  InfoCircleOutlined, ReloadOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { customAssetRoles, publicAssetRoles } from '../data/assetStore'
import { createPlans, createTasks, taskStatusMap } from '../data/mock'
import { builtInPromptTemplates } from '../data/promptCatalog'
import { savedPromptRecords, savedPromptTemplates } from '../data/promptWorkspace'
import { savedVideoScenes } from '../data/sceneWorkspace'

const route = useRoute()
const router = useRouter()
const plans = ref([...createPlans])
const currentPlanId = ref(1)
const currentPlan = computed(() => plans.value.find((p) => p.id === currentPlanId.value))
const planPercent = computed(() => Math.round(((currentPlan.value?.done || 0) / (currentPlan.value?.total || 1)) * 100))

const defaultSceneSummary = {
  prompt: '美妆新品 30 秒口播（来自场景配置）',
  role: '智青',
  size: '9:16',
  duration: 30
}
const activeScene = computed(() => savedVideoScenes.value.find(({ id }) => id === route.query.scene))
const sceneSummary = computed(() => {
  const scene = activeScene.value
  if (!scene) return defaultSceneSummary

  const prompts = [...builtInPromptTemplates, ...savedPromptRecords.value, ...savedPromptTemplates.value, ...(scene.customPrompts || [])]
  const roles = [...publicAssetRoles, ...customAssetRoles.value]
  return {
    prompt: scene.promptIds.map((id) => prompts.find((prompt) => prompt.id === id)?.title ?? '已移除的提示词').join('、') || '未选择',
    role: scene.roleIds.map((id) => roles.find((role) => role.id === id)?.name ?? '已移除的角色').join('、') || '未选择',
    size: scene.size,
    duration: scene.duration
  }
})
const editScene = () => router.push({
  name: 'scene',
  query: activeScene.value ? { edit: activeScene.value.id } : {}
})
const batchCount = ref(6)
const starting = ref(false)
const tasks = ref([...createTasks])
const runningCount = computed(() => tasks.value.filter((t) => t.status === 'running').length)
const queuedCount = computed(() => tasks.value.filter((t) => t.status === 'queued').length)

const startBatch = () => {
  starting.value = true
  const { role, size, duration } = sceneSummary.value
  setTimeout(() => {
    const now = new Date()
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
    const newTasks = Array.from({ length: batchCount.value }, (_, i) => ({
      id: `TK${stamp}${String(i + 20).padStart(3, '0')}`,
      name: `${currentPlan.value.name}-批量 ${i + 1}`,
      role,
      size,
      duration,
      progress: 0,
      status: 'queued',
      time: now.toLocaleString('zh-CN', { hour12: false })
    }))
    tasks.value = [...newTasks, ...tasks.value]
    starting.value = false
    message.success(`已提交 ${batchCount.value} 条创作任务，消耗算力 ${(batchCount.value * 380).toLocaleString()} 点`)
    // 模拟进度推进
    let n = 0
    const timer = setInterval(() => {
      n++
      const running = tasks.value.filter((t) => t.status === 'queued' && t.progress === 0).slice(0, 2)
      running.forEach((t) => { t.status = 'running'; t.progress = Math.min(100, n * 20) })
      if (n >= 6) clearInterval(timer)
    }, 1200)
  }, 600)
}
const refresh = () => message.success('队列已刷新')

// 新建计划
const newPlanVisible = ref(false)
const newPlan = reactive({ name: '', total: 20, scene: '美妆口播场景', note: '' })
const createPlan = () => {
  if (!newPlan.name) { message.warning('请输入计划名称'); return }
  const id = Math.max(...plans.value.map((p) => p.id)) + 1
  plans.value.push({ id, name: newPlan.name, total: newPlan.total, done: 0, status: '进行中' })
  currentPlanId.value = id
  newPlanVisible.value = false
  message.success('计划已创建')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.plan-strip { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; gap: 16px; flex-wrap: wrap; }
.ps-left, .ps-right { display: flex; align-items: center; gap: 12px; }
.ps-label { font-size: 12px; color: var(--text-sub); }
.ps-status { margin: 0; }
.ps-progress-text { font-size: 12px; color: var(--text-sub); }

.create-card, .queue-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; }
.create-card { padding: 20px; }
.cc-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
.cc-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.cc-sub { font-size: 11px; color: var(--text-sub); }
.scene-summary { background: #faf8ff; border: 1px solid #efe9ff; border-radius: 8px; padding: 12px 14px; }
.ss-row { display: flex; justify-content: space-between; gap: 12px; font-size: 12px; padding: 4px 0; }
.ss-row > span:first-child { color: var(--text-sub); flex-shrink: 0; }
.ss-val { text-align: right; color: #4a4f63; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ss-edit { padding-left: 0; margin-top: 4px; font-size: 12px; }
.form-divider { height: 1px; background: var(--border); margin: 14px 0 18px; }
.field { margin-bottom: 16px; }
.field label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.field-hint { font-size: 11px; color: var(--text-sub); margin-top: 6px; }
.cost-line { color: var(--primary-deep); font-size: 13px; font-weight: 600; }
.total-cost { display: flex; align-items: center; justify-content: space-between; background: #fff8f0; border: 1px solid #ffe2bf; border-radius: 8px; padding: 10px 14px; margin-bottom: 16px; font-size: 12px; }
.total-cost strong { color: #ff8f5e; font-size: 18px; }
.cc-tip { margin-top: 12px; font-size: 11px; color: var(--text-sub); text-align: center; }

.queue-card { padding: 18px 20px; }
.queue-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.queue-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.qh-right { display: flex; align-items: center; gap: 8px; }
.queue-list { display: flex; flex-direction: column; gap: 8px; min-height: 300px; }
.task-row { display: flex; align-items: center; gap: 12px; border: 1px solid var(--border); border-radius: 9px; padding: 10px 12px; }
.tr-icon { width: 36px; height: 36px; border-radius: 8px; background: #f3efff; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
.tr-main { flex: 1; min-width: 0; }
.tr-title { font-size: 13px; font-weight: 600; }
.tr-meta { font-size: 10px; color: var(--text-sub); margin-top: 3px; }
.tr-progress { margin-top: 6px; max-width: 260px; }
.tr-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
.tr-pct { font-size: 11px; color: var(--primary); }
.queue-foot { text-align: center; margin-top: 14px; font-size: 12px; color: var(--text-sub); }
.queue-foot a { cursor: pointer; }
.plan-form { margin-top: 8px; }
</style>
