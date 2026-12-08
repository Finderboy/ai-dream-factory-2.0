<template>
  <div class="home">
    <!-- 欢迎 + 账户卡片 -->
    <div class="welcome-card">
      <div class="wc-left">
        <div class="wc-greeting">下午好，星耀传媒 <span class="wave">👋</span></div>
        <div class="wc-sub">今天也要高效创作呀～ 从提示词开始，一键批量生成你的 AI 视频。</div>
        <div class="wc-chips">
          <span class="wc-chip"><CheckCircleFilled /> 企业专业版</span>
          <span class="wc-chip"><SafetyCertificateFilled /> 已实名认证</span>
          <span class="wc-chip"><ThunderboltFilled /> 算力充足</span>
        </div>
      </div>
      <div class="wc-right">
        <div class="wc-ring">
          <a-progress type="circle" :percent="74" :size="112" strokeColor="#9b7bff" trailColor="#efeaff">
            <template #format="percent"><span class="ring-num">{{ percent }}<small>%</small></span></template>
          </a-progress>
          <div class="ring-label">本月算力使用</div>
        </div>
      </div>
    </div>

    <!-- 数据概览 -->
    <div class="stat-grid">
      <StatCard label="剩余算力" :value="accountInfo.points.toLocaleString()" suffix="点" hint="本月已用 37,400" color="#7c5cff" icon="thunderbolt" />
      <StatCard label="创作中任务" value="2" suffix="个" hint="1 个排队中" color="#ff9e5e" icon="video" />
      <StatCard label="本月成片" value="48" suffix="条" hint="较上月 +12" color="#4fc3a1" icon="check" />
      <StatCard label="视频集总数" value="6" suffix="个" hint="含 2 个漫剧长片" color="#ff7a9c" icon="folder" />
    </div>

    <!-- 快捷入口 -->
    <div class="section-card">
      <div class="section-title">
        <h2>快捷入口</h2>
        <span class="section-hint">常用功能，一步直达</span>
      </div>
      <div class="quick-grid">
        <div v-for="q in quickEntries" :key="q.key" class="quick-card" @click="go(q.route)">
          <div class="qc-icon" :style="{ background: q.color + '1a', color: q.color }">
            <component :is="iconMap[q.icon]" />
          </div>
          <div class="qc-text">
            <div class="qc-title">{{ q.title }}</div>
            <div class="qc-desc">{{ q.desc }}</div>
          </div>
          <RightOutlined class="qc-arrow" />
        </div>
      </div>
    </div>

    <!-- 流程引导 -->
    <div class="section-card">
      <div class="section-title">
        <h2>创作流程引导</h2>
        <span class="section-hint">从灵感到成片，六步走完</span>
      </div>
      <div class="flow-line">
        <template v-for="(step, i) in flowSteps" :key="step.title">
          <div class="flow-step" @click="go(step.route)">
            <div class="fs-index">{{ i + 1 }}</div>
            <div class="fs-name">{{ step.title }}</div>
            <div class="fs-desc">{{ step.desc }}</div>
          </div>
          <div v-if="i < flowSteps.length - 1" class="flow-arrow"><RightOutlined /></div>
        </template>
      </div>
    </div>

    <!-- 最近任务 + 最近发布 -->
    <a-row :gutter="16" class="bottom-row">
      <a-col :span="14">
        <div class="section-card tight">
          <div class="section-title">
            <h2>最近创作任务</h2>
            <a class="link" @click="go('/records')">查看全部 &gt;</a>
          </div>
          <a-list :data-source="createTasks.slice(0, 4)" size="small">
            <template #renderItem="{ item }">
              <a-list-item>
                <a-list-item-meta>
                  <template #avatar><div class="task-avatar">🎬</div></template>
                  <template #title><span class="task-name">{{ item.name }}</span></template>
                  <template #description><span class="task-time">{{ item.id }} · {{ item.time }}</span></template>
                </a-list-item-meta>
                <div class="task-right">
                  <a-tag :color="taskStatusMap[item.status].color">{{ taskStatusMap[item.status].text }}</a-tag>
                  <a-progress v-if="item.status === 'running'" :percent="item.progress" :showInfo="false" class="task-progress" strokeColor="#7c5cff" />
                </div>
              </a-list-item>
            </template>
          </a-list>
        </div>
      </a-col>
      <a-col :span="10">
        <div class="section-card tight">
          <div class="section-title">
            <h2>最近发布</h2>
            <a class="link" @click="go('/publish-records')">查看全部 &gt;</a>
          </div>
          <div class="recent-list">
            <div v-for="r in publishRecords.slice(0, 4)" :key="r.id" class="recent-item">
              <div class="ri-platform" :style="{ background: platformColor(r.platform) }">{{ platformIcon(r.platform) }}</div>
              <div class="ri-body">
                <div class="ri-title">{{ r.video }}</div>
                <div class="ri-sub">{{ r.account }} · {{ r.time.slice(5, 16) }}</div>
              </div>
              <a-tag :color="publishStatusMap[r.status].color" class="ri-tag">{{ publishStatusMap[r.status].text }}</a-tag>
            </div>
          </div>
        </div>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import {
  CheckCircleFilled,
  SafetyCertificateFilled,
  ThunderboltFilled,
  RightOutlined,
  BulbOutlined,
  PictureOutlined,
  ThunderboltOutlined,
  RocketOutlined
} from '@ant-design/icons-vue'
import StatCard from '../components/StatCard.vue'
import {
  accountInfo,
  quickEntries,
  flowSteps,
  createTasks,
  taskStatusMap,
  publishRecords,
  publishStatusMap
} from '../data/mock'

const router = useRouter()
const go = (path) => router.push(path)
const iconMap = {
  bulb: BulbOutlined,
  scene: PictureOutlined,
  thunderbolt: ThunderboltOutlined,
  rocket: RocketOutlined
}
const platformIcon = (p) => ({ 抖音: '♪', 快手: 'K', 视频号: '视', 小红书: '红' }[p] || '·')
const platformColor = (p) => ({ 抖音: '#161823', 快手: '#ff6600', 视频号: '#07c160', 小红书: '#ff2442' }[p] || '#999')
</script>

<style scoped>
.home { max-width: 1440px; margin: 0 auto; }
.welcome-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px;
  border-radius: 14px;
  background: linear-gradient(110deg, #7c5cff 0%, #9b7bff 55%, #b79bff 100%);
  color: #fff;
  position: relative;
  overflow: hidden;
}
.welcome-card::after {
  content: '';
  position: absolute;
  right: -60px;
  top: -90px;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}
.wc-greeting { font-size: 22px; font-weight: 700; }
.wave { font-size: 20px; }
.wc-sub { margin-top: 8px; font-size: 13px; opacity: 0.9; }
.wc-chips { display: flex; gap: 10px; margin-top: 16px; flex-wrap: wrap; }
.wc-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.25);
  padding: 4px 12px;
  border-radius: 14px;
  font-size: 12px;
}
.wc-right { position: relative; z-index: 1; display: flex; align-items: center; }
.wc-ring { text-align: center; }
.ring-num { font-size: 24px; font-weight: 700; color: #fff; }
.ring-num small { font-size: 12px; }
.ring-label { margin-top: 6px; font-size: 11px; opacity: 0.9; }

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin: 18px 0;
}

.section-card {
  background: #fff;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px 22px;
  margin-bottom: 18px;
}
.section-card.tight { padding: 18px 20px; margin-bottom: 0; height: 100%; }
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title h2 { margin: 0; font-size: 16px; font-weight: 700; }
.section-hint { font-size: 12px; color: var(--text-sub); }
.link { font-size: 12px; color: var(--text-sub); cursor: pointer; }
.link:hover { color: var(--primary); }

.quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.quick-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
}
.quick-card:hover { border-color: #c9b9ff; box-shadow: 0 6px 18px rgba(124, 92, 255, 0.1); transform: translateY(-2px); }
.qc-icon { width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
.qc-text { min-width: 0; }
.qc-title { font-size: 14px; font-weight: 600; }
.qc-desc { font-size: 11px; color: var(--text-sub); margin-top: 2px; }
.qc-arrow { color: #c8ccd8; font-size: 11px; margin-left: auto; }

.flow-line { display: flex; align-items: center; }
.flow-step {
  flex: 1;
  text-align: center;
  cursor: pointer;
  padding: 6px 4px;
  border-radius: 10px;
  transition: background 0.2s;
}
.flow-step:hover { background: #f7f4ff; }
.fs-index {
  width: 34px;
  height: 34px;
  margin: 0 auto 8px;
  border-radius: 50%;
  background: linear-gradient(135deg, #9b7bff, #7c5cff);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(124, 92, 255, 0.25);
}
.fs-name { font-size: 13px; font-weight: 600; }
.fs-desc { font-size: 11px; color: var(--text-sub); margin-top: 2px; }
.flow-arrow { color: #d6d9e3; font-size: 12px; padding: 0 2px 22px; }

.bottom-row { margin-top: 0; }
.task-avatar { width: 34px; height: 34px; border-radius: 8px; background: #f3efff; display: flex; align-items: center; justify-content: center; font-size: 16px; }
.task-name { font-size: 13px; font-weight: 500; }
.task-time { font-size: 11px; color: var(--text-sub); }
.task-right { display: flex; align-items: center; gap: 12px; }
.task-progress { width: 90px; margin: 0; }

.recent-list { display: flex; flex-direction: column; gap: 10px; }
.recent-item { display: flex; align-items: center; gap: 10px; }
.ri-platform { width: 30px; height: 30px; border-radius: 8px; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex-shrink: 0; }
.ri-body { min-width: 0; flex: 1; }
.ri-title { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ri-sub { font-size: 10px; color: var(--text-sub); margin-top: 2px; }
.ri-tag { margin: 0; font-size: 10px; }
</style>
