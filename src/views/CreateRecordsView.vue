<template>
  <div class="page">
    <PageHeader title="AI 视频创作记录" tag="创作输入" tag-color="#ff9e5e"
      desc="查看正在创作和已完成的任务，成功后进入视频集，可对单条视频做二次创作。" />

    <div class="records-card">
      <div class="toolbar">
        <a-radio-group v-model:value="statusFilter" button-style="solid" class="status-tabs">
          <a-radio-button value="all">全部 <span class="tab-count">{{ tasks.length }}</span></a-radio-button>
          <a-radio-button value="running">创作中 <span class="tab-count">{{ countOf('running') }}</span></a-radio-button>
          <a-radio-button value="done">已完成 <span class="tab-count">{{ countOf('done') }}</span></a-radio-button>
          <a-radio-button value="failed">失败 <span class="tab-count">{{ countOf('failed') }}</span></a-radio-button>
        </a-radio-group>
        <div class="tool-right">
          <a-input-search v-model:value="keyword" placeholder="搜索任务名称 / ID" style="width: 240px" allow-clear />
          <a-range-picker v-model:value="dateRange" />
          <a-button @click="message.success('记录已刷新')"><ReloadOutlined /></a-button>
        </div>
      </div>

      <a-table :columns="columns" :data-source="filteredTasks" :pagination="{ pageSize: 8, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" row-key="id" size="middle">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="name-cell">
              <span class="nc-thumb">🎬</span>
              <div>
                <button type="button" class="nc-title" @click="openTask(record)">{{ record.name }}</button>
                <div class="nc-id">{{ record.id }}</div>
              </div>
            </div>
          </template>
          <template v-if="column.key === 'role'"><span class="cell-role">{{ record.role }}</span></template>
          <template v-if="column.key === 'size'"><a-tag class="size-tag">{{ record.size }}</a-tag></template>
          <template v-if="column.key === 'progress'">
            <div class="progress-cell">
              <a-progress :percent="record.progress" :size="['100%', 8]" :showInfo="false"
                :strokeColor="record.status === 'failed' ? '#ff4d4f' : '#7c5cff'" />
              <span class="pc-num">{{ record.progress }}%</span>
            </div>
          </template>
          <template v-if="column.key === 'status'">
            <a-tag :color="taskStatusMap[record.status].color">{{ taskStatusMap[record.status].text }}</a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <a-button v-if="record.status === 'done'" type="link" size="small" @click="goVideo(record)">查看成片</a-button>
            <a-button v-if="record.status === 'done'" type="link" size="small" @click="recreate(record)">二次创作</a-button>
            <a-button v-if="record.status === 'running'" type="link" size="small" @click="message.info('演示：查看实时进度')">进度</a-button>
            <a-button v-if="record.status === 'failed'" type="link" size="small" @click="retry(record)">重试</a-button>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal :open="Boolean(detailTask)" title="任务详情" :width="480" @cancel="closeTask">
      <template v-if="detailTask">
        <h2 class="task-detail-name">{{ detailTask.name }}</h2>
        <a-descriptions :column="1" size="small">
          <a-descriptions-item label="任务编号">{{ detailTask.id }}</a-descriptions-item>
          <a-descriptions-item label="角色">{{ detailTask.role }}</a-descriptions-item>
          <a-descriptions-item label="尺寸">{{ detailTask.size }}</a-descriptions-item>
          <a-descriptions-item label="创建时间">{{ detailTask.time }}</a-descriptions-item>
          <a-descriptions-item label="状态">
            <a-tag :color="taskStatusMap[detailTask.status].color">{{ taskStatusMap[detailTask.status].text }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="创作进度">
            <a-progress :percent="detailTask.progress" class="task-detail-progress"
              :stroke-color="detailTask.status === 'failed' ? '#ff4d4f' : '#7c5cff'" />
          </a-descriptions-item>
        </a-descriptions>
      </template>
      <template #footer>
        <a-button @click="closeTask">关闭</a-button>
        <a-button v-if="detailTask?.status === 'done'" type="primary" @click="goVideo">查看成片</a-button>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ReloadOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { createTasks, taskStatusMap } from '../data/mock'

const router = useRouter()
const route = useRoute()
const tasks = ref([...createTasks])
const statusFilter = ref('all')
const keyword = ref('')
const dateRange = ref([])
const detailTask = ref(null)

const openTask = (task) => { detailTask.value = task }
const closeTask = () => {
  detailTask.value = null
  if (typeof route.query.focus === 'string') {
    router.replace({ query: { ...route.query, focus: undefined } })
  }
}

watch(() => route.query.focus, (focus) => {
  const task = typeof focus === 'string' && tasks.value.find(({ id }) => id === focus)
  openTask(task || null)
}, { immediate: true })

const countOf = (s) => tasks.value.filter((t) => t.status === s).length
const filteredTasks = computed(() => tasks.value.filter((t) => {
  const okStatus = statusFilter.value === 'all' || t.status === statusFilter.value
  const okKey = !keyword.value || t.name.includes(keyword.value) || t.id.includes(keyword.value)
  return okStatus && okKey
}))

const columns = [
  { title: '任务名称', key: 'name', width: '28%' },
  { title: '角色', key: 'role', width: '9%' },
  { title: '尺寸', key: 'size', width: '9%' },
  { title: '进度', key: 'progress', width: '18%' },
  { title: '状态', key: 'status', width: '11%' },
  { title: '创建时间', dataIndex: 'time', key: 'time', width: '15%' },
  { title: '操作', key: 'action', width: '16%' }
]

const goVideo = () => router.push('/videos')
const recreate = () => router.push('/recreate')
const retry = (r) => { r.status = 'running'; r.progress = 10; message.success(`已重新提交任务 ${r.id}`) }
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.records-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.status-tabs :deep(.ant-radio-button-wrapper) { font-size: 12px; }
.tab-count { background: rgba(0,0,0,0.06); border-radius: 8px; padding: 0 5px; font-size: 10px; margin-left: 2px; }
.tool-right { display: flex; align-items: center; gap: 10px; }
.name-cell { display: flex; align-items: center; gap: 10px; }
.nc-thumb { width: 34px; height: 34px; border-radius: 7px; background: #f3efff; display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
.nc-title { padding: 0; border: 0; background: none; color: inherit; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
.nc-title:hover { color: var(--primary-deep); }
.nc-id { font-size: 10px; color: var(--text-sub); margin-top: 2px; }
.task-detail-name { margin: 16px 0; font-size: 16px; font-weight: 650; }
.task-detail-progress { width: min(100%, 225px); }
.cell-role { font-size: 12px; }
.size-tag { font-size: 10px; margin: 0; color: var(--primary-deep); background: #f3efff; border-color: #e6ddff; }
.progress-cell { display: flex; align-items: center; gap: 8px; }
.progress-cell :deep(.ant-progress) { flex: 1; margin: 0; }
.pc-num { font-size: 11px; color: var(--text-sub); width: 34px; text-align: right; }
</style>
