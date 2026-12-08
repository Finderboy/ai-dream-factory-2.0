<template>
  <div class="page">
    <PageHeader title="AI 视频提示词" tag="创作输入" tag-color="#7c5cff"
      desc="用 AI 对话生成或提炼提示词，人工可随时修改；生成后可直接带入「视频场景」开始创作。" />

    <a-tabs v-model:activeKey="activeTab" class="main-tabs">
      <!-- ============ 生成 / 提炼 ============ -->
      <a-tab-pane key="generate" tab="提示词生成 / 提炼">
        <a-row :gutter="16">
          <!-- 左：对话区 -->
          <a-col :span="16">
            <div class="chat-card">
              <div class="chat-head">
                <div class="chat-title"><RobotOutlined /> AI 提示词助手</div>
                <a-tag color="purple">多轮对话</a-tag>
              </div>
              <div class="chat-body" ref="chatBody">
                <div v-for="(msg, i) in messages" :key="i" class="msg" :class="msg.role">
                  <div class="msg-avatar">{{ msg.role === 'ai' ? '🤖' : '👤' }}</div>
                  <div class="msg-bubble">
                    <div class="msg-label">{{ msg.role === 'ai' ? 'AI 助手' : '我' }}</div>
                    <div class="msg-content">{{ msg.content }}</div>
                    <div v-if="msg.prompt" class="prompt-output">
                      <div class="po-head"><span>生成的提示词</span>
                        <a-button type="link" size="small" @click="copyPrompt(msg.prompt)"><CopyOutlined /> 复制</a-button>
                      </div>
                      <div class="po-text">{{ msg.prompt }}</div>
                      <div class="po-actions">
                        <a-button size="small" type="primary" @click="usePrompt(msg.prompt)">带入视频场景 <ArrowRightOutlined /></a-button>
                        <a-button size="small" @click="refinePrompt(msg.prompt)">继续优化</a-button>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-if="thinking" class="msg ai">
                  <div class="msg-avatar">🤖</div>
                  <div class="msg-bubble"><div class="typing"><span /><span /><span /></div></div>
                </div>
              </div>
              <div class="chat-quick">
                <span class="cq-label">试试：</span>
                <a-tag v-for="q in quickQuestions" :key="q" class="cq-tag" @click="sendQuick(q)">{{ q }}</a-tag>
              </div>
              <div class="chat-input">
                <a-textarea v-model:value="inputText" placeholder="描述你想创作的视频内容，例如：帮我写一个30秒的美妆产品带货口播…"
                  :rows="2" :disabled="thinking" @pressEnter="handleEnter" />
                <div class="ci-bottom">
                  <span class="ci-tip"><BulbOutlined /> 描述越具体，提示词越精准</span>
                  <a-button type="primary" :loading="thinking" @click="sendMessage">
                    <SendOutlined /> 生成提示词
                  </a-button>
                </div>
              </div>
            </div>
          </a-col>

          <!-- 右：模板分类 -->
          <a-col :span="8">
            <div class="side-card">
              <div class="side-head">
                <h3>提示词模板分类</h3>
                <span class="side-sub">点击套用</span>
              </div>
              <div class="cat-tabs">
                <button v-for="c in categories" :key="c" class="cat-btn"
                  :class="{ active: activeCat === c }" @click="activeCat = c">{{ c }}</button>
              </div>
              <div class="template-list">
                <div v-for="t in filteredTemplates" :key="t.id" class="template-item" @click="applyTemplate(t)">
                  <div class="ti-top">
                    <span class="ti-title">{{ t.title }}</span>
                    <span class="ti-uses">{{ t.uses }} 次使用</span>
                  </div>
                  <div class="ti-bottom">
                    <a-tag class="ti-tag">{{ t.tag }}</a-tag>
                    <ArrowRightOutlined class="ti-arrow" />
                  </div>
                </div>
                <a-empty v-if="!filteredTemplates.length" description="该分类暂无模板" />
              </div>
            </div>
          </a-col>
        </a-row>
      </a-tab-pane>

      <!-- ============ 我的提示词 ============ -->
      <a-tab-pane key="mine" tab="我的提示词">
        <div class="mine-card">
          <div class="mine-toolbar">
            <a-input-search v-model:value="searchKey" placeholder="搜索提示词标题" style="width: 280px" allow-clear />
            <a-button type="primary" @click="activeTab = 'generate'"><PlusOutlined /> 新建提示词</a-button>
          </div>
          <a-table :columns="columns" :data-source="filteredMine" :pagination="false" row-key="id" size="middle">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'title'">
                <span class="tbl-title">{{ record.title }}</span>
              </template>
              <template v-if="column.key === 'cat'">
                <a-tag class="ti-tag">{{ record.cat }}</a-tag>
              </template>
              <template v-if="column.key === 'action'">
                <a-button type="link" size="small" @click="editPrompt(record)">编辑</a-button>
                <a-button type="link" size="small" @click="usePrompt(record.title)">使用</a-button>
                <a-popconfirm title="确定删除？" @confirm="deletePrompt(record.id)">
                  <a-button type="link" size="small" danger>删除</a-button>
                </a-popconfirm>
              </template>
            </template>
          </a-table>
        </div>
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  RobotOutlined, CopyOutlined, ArrowRightOutlined, SendOutlined,
  BulbOutlined, PlusOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { promptTemplates, myPrompts } from '../data/mock'

const router = useRouter()
const activeTab = ref('generate')

// 对话
const messages = ref([
  { role: 'ai', content: '你好！我是你的 AI 提示词助手。告诉我你想创作什么视频，我可以帮你生成结构化的视频提示词，也可以帮你把一段想法提炼成专业提示词。' }
])
const inputText = ref('')
const thinking = ref(false)
const chatBody = ref(null)
const quickQuestions = [
  '30秒美妆带货口播', '提炼这段文案', '生成剧情短片提示词'
]

const scrollBottom = () => nextTick(() => { if (chatBody.value) chatBody.value.scrollTop = chatBody.value.scrollHeight })

const buildPrompt = (topic) => `【视频主题】${topic}\n【画面】人物正面近景，背景简洁明亮，光线柔和，构图居中\n【动作】自然表达，配合手势强调重点\n【风格】真实质感，色调温暖，节奏明快\n【时长】30 秒，竖屏 9:16`

const sendMessage = () => {
  const text = inputText.value.trim()
  if (!text || thinking.value) return
  messages.value.push({ role: 'user', content: text })
  inputText.value = ''
  thinking.value = true
  scrollBottom()
  setTimeout(() => {
    messages.value.push({
      role: 'ai',
      content: '已根据你的需求生成结构化提示词，可直接使用或继续对话优化：',
      prompt: buildPrompt(text)
    })
    thinking.value = false
    scrollBottom()
  }, 900)
}
const handleEnter = (e) => { if (!e.shiftKey) { e.preventDefault(); sendMessage() } }
const sendQuick = (q) => { inputText.value = q; sendMessage() }
const refinePrompt = (p) => { inputText.value = `请在以下提示词基础上，让画面更有感染力：\n${p}`; message.info('已填入优化要求，可继续修改后发送') }

const copyPrompt = async (p) => {
  try { await navigator.clipboard.writeText(p); message.success('已复制提示词') }
  catch { message.info('请手动复制提示词文本') }
}
const usePrompt = (p) => {
  sessionStorage.setItem('dreamfactory_prompt', p)
  message.success('已带入视频场景')
  router.push('/scene')
}

// 模板分类
const categories = ['全部', '口播带货', '知识科普', '剧情短片']
const activeCat = ref('全部')
const filteredTemplates = computed(() =>
  activeCat.value === '全部' ? promptTemplates : promptTemplates.filter((t) => t.cat === activeCat.value)
)
const applyTemplate = (t) => {
  inputText.value = `用「${t.title}」模板创作一段视频`
  activeTab.value = 'generate'
  message.success(`已套用模板：${t.title}`)
}

// 我的提示词
const searchKey = ref('')
const promptList = ref([...myPrompts])
const filteredMine = computed(() => promptList.value.filter((p) => p.title.includes(searchKey.value)))
const columns = [
  { title: '提示词标题', key: 'title', width: '38%' },
  { title: '分类', key: 'cat', width: '18%' },
  { title: '更新时间', dataIndex: 'updated', key: 'updated', width: '28%' },
  { title: '操作', key: 'action', width: '16%' }
]
const editPrompt = (r) => { inputText.value = r.title; activeTab.value = 'generate'; message.info('已载入，可修改后重新生成') }
const deletePrompt = (id) => { promptList.value = promptList.value.filter((p) => p.id !== id); message.success('已删除') }
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.main-tabs :deep(.ant-tabs-nav) { margin-bottom: 18px; }
.chat-card, .side-card, .mine-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; }
.chat-card { overflow: hidden; }
.chat-head { height: 52px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); }
.chat-title { font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.chat-title .anticon { color: var(--primary); font-size: 18px; }
.chat-body { height: 430px; overflow-y: auto; padding: 18px; background: #fafbfe; }
.msg { display: flex; gap: 10px; margin-bottom: 18px; }
.msg.user { flex-direction: row-reverse; }
.msg-avatar { width: 32px; height: 32px; border-radius: 50%; background: #efeaff; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
.msg-bubble { max-width: 82%; }
.msg.user .msg-bubble { display: flex; flex-direction: column; align-items: flex-end; }
.msg-label { font-size: 11px; color: var(--text-sub); margin-bottom: 4px; }
.msg-content { background: #fff; border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; font-size: 13px; line-height: 1.7; white-space: pre-wrap; }
.msg.user .msg-content { background: #7c5cff; color: #fff; border-color: #7c5cff; }
.prompt-output { margin-top: 8px; background: #fff; border: 1px solid #e6ddff; border-radius: 10px; padding: 12px 14px; width: 100%; }
.po-head { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; color: var(--primary-deep); }
.po-text { font-size: 12px; line-height: 1.8; color: #4a4f63; background: #faf8ff; border-radius: 6px; padding: 10px 12px; margin: 8px 0; white-space: pre-wrap; }
.po-actions { display: flex; gap: 8px; }
.typing { display: flex; gap: 4px; padding: 12px 16px; background: #fff; border: 1px solid var(--border); border-radius: 10px; width: fit-content; }
.typing span { width: 6px; height: 6px; border-radius: 50%; background: #b9a9ff; animation: blink 1.2s infinite; }
.typing span:nth-child(2) { animation-delay: 0.2s; }
.typing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes blink { 0%, 60%, 100% { opacity: 0.3; } 30% { opacity: 1; } }
.chat-quick { padding: 10px 18px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cq-label { font-size: 12px; color: var(--text-sub); }
.cq-tag { cursor: pointer; margin: 0; border-color: #e6ddff; color: var(--primary-deep); }
.chat-input { padding: 14px 18px 16px; }
.chat-input :deep(textarea) { resize: none; }
.ci-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; }
.ci-tip { font-size: 11px; color: var(--text-sub); }

.side-card { padding: 18px; }
.side-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.side-head h3 { margin: 0; font-size: 15px; font-weight: 700; }
.side-sub { font-size: 11px; color: var(--text-sub); }
.cat-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.cat-btn { border: 1px solid #e7e9f0; background: #fff; color: #5a5f72; font-size: 11px; padding: 4px 10px; border-radius: 14px; cursor: pointer; }
.cat-btn.active { background: var(--primary); border-color: var(--primary); color: #fff; }
.template-list { display: flex; flex-direction: column; gap: 8px; max-height: 480px; overflow-y: auto; }
.template-item { border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; cursor: pointer; transition: all 0.15s; }
.template-item:hover { border-color: #c9b9ff; background: #fbf9ff; }
.ti-top { display: flex; align-items: center; justify-content: space-between; }
.ti-title { font-size: 13px; font-weight: 600; }
.ti-uses { font-size: 10px; color: var(--text-sub); }
.ti-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.ti-tag { margin: 0; font-size: 10px; color: var(--primary-deep); background: #f3efff; border-color: #e6ddff; }
.ti-arrow { color: #c8ccd8; font-size: 11px; }

.mine-card { padding: 18px; }
.mine-toolbar { display: flex; justify-content: space-between; margin-bottom: 16px; }
.tbl-title { font-weight: 600; }
</style>
