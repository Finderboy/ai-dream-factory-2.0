<template>
  <div class="page">
    <PageHeader title="账户授权" tag="运营分发" tag-color="#4fc3a1"
      desc="授权抖音、快手、视频号、小红书等平台账号，供发布任务引用进行多账号矩阵营销。" />

    <!-- 平台概览 -->
    <div class="platform-strip">
      <div v-for="p in platforms" :key="p.id" class="platform-card">
        <div class="pc-icon" :style="{ background: p.color }">{{ p.icon }}</div>
        <div class="pc-name">{{ p.name }}</div>
        <div class="pc-count">{{ accounts.filter(a => a.platform === p.name && a.status === '已授权').length }} 个已授权</div>
      </div>
      <div class="platform-add" @click="openAuth">
        <PlusOutlined /><span>授权新账号</span>
      </div>
    </div>

    <div class="accounts-card">
      <div class="ac-head">
        <h3>已授权账号</h3>
        <span class="ac-sub">共 {{ accounts.length }} 个账号</span>
      </div>
      <a-table :columns="columns" :data-source="accounts" row-key="id" :pagination="false" size="middle">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'account'">
            <div class="account-cell">
              <div class="ac-avatar" :style="{ background: platformColor(record.platform) }">{{ record.avatar }}</div>
              <div>
                <div class="ac-name">{{ record.name }}</div>
                <div class="ac-platform">{{ record.platform }}</div>
              </div>
            </div>
          </template>
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === '已授权' ? 'success' : 'warning'">{{ record.status }}</a-tag>
          </template>
          <template v-if="column.key === 'action'">
            <a-button v-if="record.status === '待授权'" type="link" size="small" @click="doAuth(record)">去授权</a-button>
            <a-button v-else type="link" size="small" @click="viewAccount(record)">详情</a-button>
            <a-popconfirm title="确定取消授权？" @confirm="cancelAuth(record.id)">
              <a-button type="link" size="small" danger>取消授权</a-button>
            </a-popconfirm>
          </template>
        </template>
      </a-table>
    </div>

    <!-- 授权弹窗 -->
    <a-modal v-model:open="authVisible" title="授权新账号" ok-text="确认授权" cancel-text="取消" :ok-button-props="{ disabled: !authPlatform }" @ok="submitAuth">
      <div class="auth-form">
        <div class="field">
          <label>选择平台</label>
          <div class="auth-platforms">
            <button v-for="p in platforms" :key="p.id" class="ap-btn" :class="{ active: authPlatform === p.name }" @click="authPlatform = p.name">
              <span class="ap-icon" :style="{ background: p.color }">{{ p.icon }}</span>
              <span>{{ p.name }}</span>
            </button>
          </div>
        </div>
        <div class="field">
          <label>账号名称</label>
          <a-input v-model:value="authName" placeholder="输入平台账号昵称" />
        </div>
        <div class="auth-tip">
          <QrcodeOutlined /> 演示原型：实际授权将跳转平台扫码登录页，授权后自动回填账号信息。
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import { PlusOutlined, QrcodeOutlined } from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { platforms, accounts as seedAccounts } from '../data/mock'

const accounts = ref([...seedAccounts])
const platformColor = (p) => ({ 抖音: '#161823', 快手: '#ff6600', 视频号: '#07c160', 小红书: '#ff2442' }[p] || '#999')

const columns = [
  { title: '账号', key: 'account', width: '34%' },
  { title: '粉丝数', dataIndex: 'fans', key: 'fans', width: '16%' },
  { title: '授权状态', key: 'status', width: '18%' },
  { title: '授权时间', key: 'authTime', width: '16%', customRender: () => '2026-12-01' },
  { title: '操作', key: 'action', width: '16%' }
]

const authVisible = ref(false)
const authPlatform = ref('')
const authName = ref('')
const openAuth = () => { authPlatform.value = ''; authName.value = ''; authVisible.value = true }
const submitAuth = () => {
  if (!authName.value) return message.warning('请输入账号名称')
  accounts.value.push({
    id: accounts.value.length + 1,
    platform: authPlatform.value,
    name: authName.value,
    avatar: '⭐',
    status: '已授权',
    fans: '0'
  })
  authVisible.value = false
  message.success(`${authPlatform.value} 账号授权成功`)
}
const doAuth = (r) => { r.status = '已授权'; r.fans = '1.2万'; message.success(`已授权：${r.name}`) }
const cancelAuth = (id) => { accounts.value = accounts.value.filter((a) => a.id !== id); message.success('已取消授权') }
const viewAccount = (r) => message.info(`${r.name} · ${r.platform} · 粉丝 ${r.fans}`)
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.platform-strip { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px; }
.platform-card, .platform-add { background: #fff; border: 1px solid var(--border); border-radius: 10px; padding: 14px 12px; text-align: center; }
.pc-icon { width: 38px; height: 38px; border-radius: 10px; color: #fff; font-size: 16px; font-weight: 700; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; }
.pc-name { font-size: 13px; font-weight: 600; }
.pc-count { font-size: 11px; color: var(--text-sub); margin-top: 3px; }
.platform-add { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border-style: dashed; color: var(--text-sub); font-size: 12px; cursor: pointer; }
.platform-add:hover { border-color: var(--primary); color: var(--primary); }
.platform-add .anticon { font-size: 18px; }
.accounts-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.ac-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 16px; }
.ac-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.ac-sub { font-size: 12px; color: var(--text-sub); }
.account-cell { display: flex; align-items: center; gap: 10px; }
.ac-avatar { width: 36px; height: 36px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
.ac-name { font-size: 13px; font-weight: 600; }
.ac-platform { font-size: 10px; color: var(--text-sub); margin-top: 2px; }
.auth-form .field { margin-bottom: 18px; }
.auth-form .field label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.auth-platforms { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.ap-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border: 1px solid var(--border); border-radius: 8px; background: #fff; font-size: 11px; cursor: pointer; }
.ap-btn.active { border-color: var(--primary); background: #f7f4ff; color: var(--primary); font-weight: 600; }
.ap-icon { width: 28px; height: 28px; border-radius: 7px; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; }
.auth-tip { background: #faf8ff; border-radius: 8px; padding: 10px 12px; font-size: 11px; color: var(--text-sub); line-height: 1.6; }
.auth-tip .anticon { color: var(--primary); margin-right: 4px; }
</style>
