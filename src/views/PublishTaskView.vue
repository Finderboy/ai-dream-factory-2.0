<template>
  <div class="page">
    <PageHeader title="发布任务" tag="运营分发" tag-color="#4fc3a1"
      desc="引用 AI 视频集或剪辑视频集，选择授权账号发起多平台发布，并跟踪发布结果。" />

    <a-row :gutter="16">
      <!-- 左：发布配置 -->
      <a-col :span="15">
        <div class="config-card">
          <div class="cfg-step">
            <div class="step-head"><span class="step-no">1</span><h3>选择视频来源</h3></div>
            <a-radio-group v-model:value="sourceType" button-style="solid" class="source-tabs">
              <a-radio-button value="ai"><VideoCameraOutlined /> AI 视频集</a-radio-button>
              <a-radio-button value="edited"><ScissorOutlined /> 剪辑视频集</a-radio-button>
            </a-radio-group>
            <div class="video-picker">
              <div v-for="v in sourceVideos" :key="v.id" class="vp-item" :class="{ selected: selectedVideoIds.includes(v.id) }" @click="toggleVideo(v.id)">
                <div class="vp-cover" :style="{ background: v.cover }"><span>{{ v.emoji }}</span></div>
                <div class="vp-name">{{ v.title }}</div>
                <div v-if="selectedVideoIds.includes(v.id)" class="vp-check"><CheckOutlined /></div>
              </div>
            </div>
            <div class="step-tip">已选 {{ selectedVideoIds.length }} 个视频</div>
          </div>

          <div class="cfg-step">
            <div class="step-head"><span class="step-no">2</span><h3>选择发布账号</h3><a class="step-link" @click="$router.push('/auth')">管理授权 &gt;</a></div>
            <div class="account-grid">
              <div v-for="a in accounts" :key="a.id" class="account-item" :class="{ selected: selectedAccountIds.includes(a.id), disabled: a.status !== '已授权' }" @click="toggleAccount(a)">
                <div class="ai-avatar" :style="{ background: platformColor(a.platform) }">{{ a.avatar }}</div>
                <div class="ai-body">
                  <div class="ai-name">{{ a.name }}</div>
                  <div class="ai-platform">{{ a.platform }} · {{ a.fans }}粉丝</div>
                </div>
                <div v-if="selectedAccountIds.includes(a.id)" class="ai-check"><CheckOutlined /></div>
              </div>
            </div>
          </div>

          <div class="cfg-step">
            <div class="step-head"><span class="step-no">3</span><h3>发布设置</h3></div>
            <a-row :gutter="16">
              <a-col :span="12">
                <div class="field"><label>发布时间</label>
                  <a-radio-group v-model:value="publishTime" button-style="solid" class="time-group">
                    <a-radio-button value="now">立即发布</a-radio-button>
                    <a-radio-button value="schedule">定时发布</a-radio-button>
                  </a-radio-group>
                  <a-date-picker v-if="publishTime === 'schedule'" v-model:value="scheduleDate" show-time style="width: 100%; margin-top: 10px" />
                </div>
              </a-col>
              <a-col :span="12">
                <div class="field"><label>发布间隔（分钟）</label>
                  <a-input-number v-model:value="interval" :min="0" :max="120" style="width: 100%" addon-after="分钟" />
                  <div class="field-hint">多账号发布时的间隔，避免风控</div>
                </div>
              </a-col>
            </a-row>
            <div class="field"><label>发布文案</label>
              <a-textarea v-model:value="caption" :rows="2" placeholder="可选，留空则使用视频标题" />
            </div>
          </div>
        </div>
      </a-col>

      <!-- 右：发布摘要 -->
      <a-col :span="9">
        <div class="summary-card">
          <div class="sum-head"><h3>发布摘要</h3><RocketOutlined /></div>
          <div class="sum-row"><span>视频来源</span><strong>{{ sourceType === 'ai' ? 'AI 视频集' : '剪辑视频集' }}</strong></div>
          <div class="sum-row"><span>视频数量</span><strong>{{ selectedVideoIds.length }} 个</strong></div>
          <div class="sum-row"><span>发布账号</span><strong>{{ selectedAccountIds.length }} 个</strong></div>
          <div class="sum-row"><span>覆盖平台</span><strong>{{ platformNames || '—' }}</strong></div>
          <div class="sum-row"><span>发布时间</span><strong>{{ publishTime === 'now' ? '立即发布' : '定时发布' }}</strong></div>
          <div class="sum-total">
            <div><span>预计发布</span><strong>{{ selectedVideoIds.length * selectedAccountIds.length }}</strong><span>条</span></div>
          </div>
          <a-button type="primary" block size="large" :loading="submitting" @click="submitPublish">
            <RocketOutlined /> 确认发布
          </a-button>
          <div class="sum-tip"><InfoCircleOutlined /> 发布任务提交后可在「发布记录」跟踪结果</div>
        </div>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  VideoCameraOutlined, ScissorOutlined, CheckOutlined, RocketOutlined, InfoCircleOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { videos, editedVideos, accounts as seedAccounts } from '../data/mock'

const router = useRouter()
const sourceType = ref('ai')
const sourceVideos = computed(() => (sourceType.value === 'ai' ? videos : editedVideos))
const selectedVideoIds = ref([])
const initialVideo = sessionStorage.getItem('dreamfactory_publish_video')
if (initialVideo) {
  const v = videos.find((x) => x.title === initialVideo)
  if (v) selectedVideoIds.value = [v.id]
}
const toggleVideo = (id) => {
  const i = selectedVideoIds.value.indexOf(id)
  if (i >= 0) selectedVideoIds.value.splice(i, 1)
  else selectedVideoIds.value.push(id)
}

const accounts = ref([...seedAccounts])
const selectedAccountIds = ref([1, 2, 4])
const platformColor = (p) => ({ 抖音: '#161823', 快手: '#ff6600', 视频号: '#07c160', 小红书: '#ff2442' }[p] || '#999')
const toggleAccount = (a) => {
  if (a.status !== '已授权') return message.warning('该账号尚未授权')
  const i = selectedAccountIds.value.indexOf(a.id)
  if (i >= 0) selectedAccountIds.value.splice(i, 1)
  else selectedAccountIds.value.push(a.id)
}
const platformNames = computed(() => {
  const names = [...new Set(accounts.value.filter((a) => selectedAccountIds.value.includes(a.id)).map((a) => a.platform))]
  return names.join('、')
})

const publishTime = ref('now')
const scheduleDate = ref()
const interval = ref(5)
const caption = ref('')
const submitting = ref(false)

const submitPublish = () => {
  if (!selectedVideoIds.value.length) return message.warning('请选择要发布的视频')
  if (!selectedAccountIds.value.length) return message.warning('请选择发布账号')
  if (publishTime.value === 'schedule' && !scheduleDate.value) return message.warning('请选择定时发布时间')
  submitting.value = true
  setTimeout(() => {
    submitting.value = false
    message.success(`发布任务已提交：${selectedVideoIds.value.length} 个视频 × ${selectedAccountIds.value.length} 个账号`)
    router.push('/publish-records')
  }, 800)
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.config-card, .summary-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; }
.config-card { padding: 20px 22px; }
.cfg-step { padding: 16px 0; border-bottom: 1px solid var(--border); }
.cfg-step:first-child { padding-top: 0; }
.cfg-step:last-child { border-bottom: 0; padding-bottom: 0; }
.step-head { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.step-no { width: 22px; height: 22px; border-radius: 50%; background: #f3efff; color: var(--primary); font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.step-head h3 { margin: 0; font-size: 15px; font-weight: 700; }
.step-link { margin-left: auto; font-size: 12px; color: var(--text-sub); cursor: pointer; }
.source-tabs { margin-bottom: 12px; }
.video-picker { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.vp-item { position: relative; text-align: center; cursor: pointer; padding: 5px; border: 2px solid transparent; border-radius: 9px; }
.vp-item.selected { border-color: var(--primary); background: #f7f4ff; }
.vp-cover { height: 54px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 24px; }
.vp-name { font-size: 10px; margin-top: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vp-check { position: absolute; top: 3px; right: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--primary); color: #fff; font-size: 9px; display: flex; align-items: center; justify-content: center; }
.step-tip { font-size: 11px; color: var(--text-sub); margin-top: 8px; }
.account-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.account-item { display: flex; align-items: center; gap: 10px; border: 1px solid var(--border); border-radius: 9px; padding: 9px 11px; cursor: pointer; position: relative; }
.account-item.selected { border-color: var(--primary); background: #f7f4ff; }
.account-item.disabled { opacity: 0.5; cursor: not-allowed; }
.ai-avatar { width: 32px; height: 32px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
.ai-body { min-width: 0; }
.ai-name { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ai-platform { font-size: 10px; color: var(--text-sub); margin-top: 2px; }
.ai-check { position: absolute; right: 8px; top: 8px; color: var(--primary); font-size: 12px; }
.field { margin-bottom: 14px; }
.field label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.field-hint { font-size: 11px; color: var(--text-sub); margin-top: 6px; }
.time-group { display: flex; }

.summary-card { padding: 20px; position: sticky; top: 16px; }
.sum-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.sum-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.sum-head .anticon { color: var(--primary); font-size: 18px; }
.sum-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed var(--border); font-size: 12px; }
.sum-row span { color: var(--text-sub); }
.sum-row strong { font-weight: 600; }
.sum-total { background: #faf8ff; border: 1px solid #efe9ff; border-radius: 8px; padding: 14px; margin: 18px 0; text-align: center; }
.sum-total span { font-size: 12px; color: var(--text-sub); }
.sum-total strong { font-size: 28px; color: var(--primary); margin: 0 6px; }
.sum-tip { font-size: 11px; color: var(--text-sub); margin-top: 12px; text-align: center; }
.sum-tip .anticon { color: var(--primary); margin-right: 4px; }
</style>
