<template>
  <div class="page">
    <PageHeader title="发布记录" tag="运营分发" tag-color="#4fc3a1"
      desc="跟踪每条发布任务的结果；算力消耗与权益可在用户中心查询。" />

    <div class="stat-row">
      <div class="mini-stat"><span>今日发布</span><strong>{{ records.length }}</strong><small>条</small></div>
      <div class="mini-stat success"><span>发布成功</span><strong>{{ countOf('success') }}</strong><small>条</small></div>
      <div class="mini-stat running"><span>发布中</span><strong>{{ countOf('running') }}</strong><small>条</small></div>
      <div class="mini-stat fail"><span>发布失败</span><strong>{{ countOf('failed') }}</strong><small>条</small></div>
    </div>

    <div class="records-card">
      <div class="toolbar">
        <a-radio-group v-model:value="statusFilter" button-style="solid">
          <a-radio-button value="all">全部</a-radio-button>
          <a-radio-button value="success">发布成功</a-radio-button>
          <a-radio-button value="running">发布中</a-radio-button>
          <a-radio-button value="failed">发布失败</a-radio-button>
        </a-radio-group>
        <a-input-search v-model:value="keyword" placeholder="搜索视频 / 账号 / 任务ID" style="width: 280px" allow-clear />
      </div>

      <a-table :columns="columns" :data-source="filtered" row-key="id" :pagination="{ pageSize: 8, showTotal: (t) => `共 ${t} 条` }" size="middle">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'video'">
            <div class="video-cell"><span class="vc-icon">🎬</span><span>{{ record.video }}</span></div>
          </template>
          <template v-if="column.key === 'platform'">
            <span class="platform-cell"><span class="pf-icon" :style="{ background: platformColor(record.platform) }">{{ platformIcon(record.platform) }}</span>{{ record.platform }}</span>
          </template>
          <template v-if="column.key === 'status'">
            <a-tag :color="publishStatusMap[record.status].color">{{ publishStatusMap[record.status].text }}</a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <a-button type="link" size="small" @click="viewDetail(record)">详情</a-button>
            <a-button v-if="record.status === 'failed'" type="link" size="small" @click="retry(record)">重新发布</a-button>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal v-model:open="detailVisible" :title="detail?.id" width="520px" :footer="null">
      <a-descriptions :column="1" bordered class="detail-desc">
        <a-descriptions-item label="发布视频">{{ detail?.video }}</a-descriptions-item>
        <a-descriptions-item label="目标账号">{{ detail?.account }}</a-descriptions-item>
        <a-descriptions-item label="发布平台">{{ detail?.platform }}</a-descriptions-item>
        <a-descriptions-item label="发布时间">{{ detail?.time }}</a-descriptions-item>
        <a-descriptions-item label="发布状态">
          <a-tag :color="detail ? publishStatusMap[detail.status].color : ''">{{ detail ? publishStatusMap[detail.status].text : '' }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="结果说明">{{ detail?.status === 'failed' ? '平台接口返回超时，请稍后重试' : '已成功发布到目标平台' }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { message } from 'ant-design-vue'
import PageHeader from '../components/PageHeader.vue'
import { publishRecords as seedRecords, publishStatusMap } from '../data/mock'

const records = ref([...seedRecords])
const statusFilter = ref('all')
const keyword = ref('')
const countOf = (s) => records.value.filter((r) => r.status === s).length
const filtered = computed(() => records.value.filter((r) => {
  const okStatus = statusFilter.value === 'all' || r.status === statusFilter.value
  const okKey = !keyword.value || r.video.includes(keyword.value) || r.account.includes(keyword.value) || r.id.includes(keyword.value)
  return okStatus && okKey
}))

const platformIcon = (p) => ({ 抖音: '♪', 快手: 'K', 视频号: '视', 小红书: '红' }[p] || '·')
const platformColor = (p) => ({ 抖音: '#161823', 快手: '#ff6600', 视频号: '#07c160', 小红书: '#ff2442' }[p] || '#999')

const columns = [
  { title: '任务 ID', dataIndex: 'id', key: 'id', width: '17%' },
  { title: '发布视频', key: 'video', width: '24%' },
  { title: '目标账号', dataIndex: 'account', key: 'account', width: '18%' },
  { title: '平台', key: 'platform', width: '11%' },
  { title: '发布时间', dataIndex: 'time', key: 'time', width: '16%' },
  { title: '状态', key: 'status', width: '10%' },
  { title: '操作', key: 'action', width: '12%' }
]

const detailVisible = ref(false)
const detail = ref(null)
const viewDetail = (r) => { detail.value = r; detailVisible.value = true }
const retry = (r) => { r.status = 'running'; message.success(`已重新提交：${r.id}`) }
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
.mini-stat { background: #fff; border: 1px solid var(--border); border-radius: 10px; padding: 14px 18px; display: flex; align-items: baseline; gap: 6px; }
.mini-stat span { font-size: 12px; color: var(--text-sub); margin-right: auto; }
.mini-stat strong { font-size: 24px; font-weight: 700; }
.mini-stat small { font-size: 11px; color: var(--text-sub); }
.mini-stat.success strong { color: #52c41a; }
.mini-stat.running strong { color: var(--primary); }
.mini-stat.fail strong { color: #ff4d4f; }
.records-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; gap: 12px; flex-wrap: wrap; }
.video-cell { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.vc-icon { width: 28px; height: 28px; border-radius: 6px; background: #f3efff; display: flex; align-items: center; justify-content: center; font-size: 13px; }
.platform-cell { display: flex; align-items: center; gap: 6px; font-size: 12px; }
.pf-icon { width: 20px; height: 20px; border-radius: 5px; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; }
.detail-desc :deep(.ant-descriptions-item-label) { width: 110px; }
</style>
