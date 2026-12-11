<template>
  <section class="home-dashboard" aria-label="工作台概况">
    <section class="dashboard-column" aria-labelledby="home-account-heading">
      <div class="dashboard-heading">
        <h2 id="home-account-heading">账户概览</h2>
      </div>
      <div class="metric-grid">
        <div v-for="metric in metrics" :key="metric.label" class="metric-tile" :class="metric.tone">
          <span class="metric-icon" aria-hidden="true"><component :is="metric.icon" /></span>
          <dl class="metric-copy">
            <dt>{{ metric.label }}</dt>
            <dd>{{ metric.value }}</dd>
          </dl>
          <span class="metric-echo" aria-hidden="true"><component :is="metric.icon" /></span>
        </div>
      </div>
    </section>

    <section class="dashboard-column" aria-labelledby="home-tasks-heading">
      <div class="dashboard-heading">
        <h2 id="home-tasks-heading">最近生成任务</h2>
        <router-link class="dashboard-link" :to="{ name: 'records' }">创作记录 <RightOutlined aria-hidden="true" /></router-link>
      </div>
      <div class="dashboard-panel activity-scroll">
        <ul class="activity-list">
          <li v-for="task in recentTasks" :key="task.id">
            <router-link class="activity-row" :to="{ name: 'records', query: { focus: task.id } }">
              <span class="activity-icon" aria-hidden="true"><FileTextOutlined /></span>
              <div class="activity-main">
                <div class="activity-primary">
                  <strong class="activity-name" :title="task.name">{{ task.name }}</strong>
                  <span class="activity-status" :class="task.status">{{ task.status === 'running' ? '生成中' : taskStatusMap[task.status].text }}</span>
                </div>
                <div class="activity-meta">
                  <span>{{ task.role }} · {{ task.size }}</span>
                  <time :datetime="task.time.replace(' ', 'T')">{{ task.time.slice(5) }}</time>
                </div>
                <div
                  v-if="task.status === 'running'"
                  class="activity-progress"
                  role="progressbar"
                  :aria-label="task.name + ' 创作进度'"
                  :aria-valuenow="task.progress"
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <span :style="{ width: task.progress + '%' }"></span>
                </div>
              </div>
            </router-link>
          </li>
        </ul>
      </div>
    </section>

    <section class="dashboard-column dashboard-workflow" aria-labelledby="home-workflow-heading">
      <div class="dashboard-heading">
        <h2 id="home-workflow-heading">创作流程</h2>
      </div>
      <ol class="dashboard-panel workflow-list">
        <li v-for="step in workflow" :key="step.title" class="workflow-row">
          <span class="workflow-icon" aria-hidden="true"><component :is="step.icon" /></span>
          <div class="workflow-main">
            <h3>{{ step.title }}</h3>
            <p>{{ step.description }}</p>
            <div class="workflow-links">
              <router-link v-for="link in step.links" :key="link.label" :to="link.to">{{ link.label }}</router-link>
            </div>
          </div>
        </li>
      </ol>
    </section>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import {
  AppstoreOutlined,
  BankOutlined,
  BulbOutlined,
  FileTextOutlined,
  RightOutlined,
  SendOutlined,
  VideoCameraOutlined,
  ThunderboltOutlined,
  UserOutlined
} from '@ant-design/icons-vue'
import { creationTasks, remainingCreationPoints } from '../data/creationWorkspace'
import { readDramaProjects } from '../data/dramaWorkspace'
import { publishRecords, taskStatusMap, videos } from '../data/mock'

const formatCount = (value) => value.toLocaleString('zh-CN')
const publishedVideos = new Set(publishRecords.filter(({ status }) => status === 'success').map(({ video }) => video))
const seedVideoIds = videos.filter(({ kind }) => kind === 'video').map(({ id }) => String(id))
const generatedCount = computed(() => new Set([
  ...seedVideoIds,
  ...creationTasks.value.filter(({ status, videoId }) => status === 'done' && videoId != null).map(({ videoId }) => String(videoId))
]).size)

function countDramaShots() {
  try {
    return readDramaProjects().flatMap(({ episodes }) => episodes).reduce((total, { shots }) => total + shots.length, 0)
  } catch {
    return 0
  }
}

const dramaShotCount = countDramaShots()
const metrics = computed(() => [
  { label: '剩余算力', value: formatCount(remainingCreationPoints.value), icon: ThunderboltOutlined, tone: 'metric-blue' },
  { label: '已生成 AI 视频', value: formatCount(generatedCount.value), icon: VideoCameraOutlined, tone: 'metric-violet' },
  { label: 'AI 漫剧分镜总数', value: formatCount(dramaShotCount), icon: FileTextOutlined, tone: 'metric-coral' },
  { label: '已发布内容', value: formatCount(publishedVideos.size), icon: SendOutlined, tone: 'metric-teal' }
])

const recentTasks = computed(() => [...creationTasks.value].sort((first, second) => second.time.localeCompare(first.time)))

const workflow = [
  {
    title: '企业管理',
    description: '整理企业简介和产品信息',
    icon: BankOutlined,
    links: [{ label: '企业知识库', to: { name: 'knowledge' } }]
  },
  {
    title: 'AI 角色库',
    description: '选用公共角色或定制人物',
    icon: UserOutlined,
    links: [
      { label: '公共角色', to: { name: 'role' } },
      { label: '我的角色', to: { name: 'role', query: { tab: 'mine' } } }
    ]
  },
  {
    title: '提示词智能体',
    description: '生成场景提示词，或提炼可复用模板',
    icon: BulbOutlined,
    links: [
      { label: '场景提示词智能体', to: { name: 'prompt', query: { mode: 'generate' } } },
      { label: '提示词提炼智能体', to: { name: 'prompt', query: { mode: 'reverse' } } }
    ]
  },
  {
    title: '场景与批量创作',
    description: '组合场景素材，创建 AI 视频批量创作任务',
    icon: AppstoreOutlined,
    links: [
      { label: '我的素材库', to: { name: 'material' } },
      { label: '视频场景', to: { name: 'scene' } },
      { label: '批量创作任务', to: { name: 'batch' } }
    ]
  }
]
</script>

<style scoped>
.home-dashboard {
  --dashboard-height: 284px;
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 1.07fr) minmax(0, 1fr);
  gap: 16px;
}

.dashboard-column { min-width: 0; }

.dashboard-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 11px;
}

.dashboard-heading h2 {
  margin: 0;
  color: #27243b;
  font-size: 16px;
  font-weight: 730;
  line-height: 1.35;
}

.dashboard-link {
  color: #6d638d;
  font-size: 12px;
  white-space: nowrap;
}

.dashboard-link:hover,
.dashboard-link:focus-visible { color: var(--primary-deep); }

.metric-grid {
  display: grid;
  height: var(--dashboard-height);
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.metric-tile {
  position: relative;
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 9px;
  overflow: hidden;
  padding: 12px 11px;
  isolation: isolate;
  border: 1px solid var(--metric-edge);
  border-radius: 11px;
  background: radial-gradient(ellipse at 78% 108%, var(--metric-glow), transparent 66%), linear-gradient(135deg, #fff, var(--metric-base));
}

.metric-tile::before {
  position: absolute;
  right: -29px;
  bottom: -53px;
  z-index: -1;
  width: 139px;
  height: 123px;
  transform: rotate(-29deg);
  border: 18px solid var(--metric-ring);
  border-radius: 50%;
  content: "";
}

.metric-blue {
  --metric-base: #f2f6ff;
  --metric-edge: #dce6fe;
  --metric-glow: #e5edff;
  --metric-ring: #e4ebff;
  --metric-light: #8aafff;
  --metric-dark: #3968df;
}

.metric-violet {
  --metric-base: #f7f2ff;
  --metric-edge: #ede0f9;
  --metric-glow: #f0e7fc;
  --metric-ring: #ede2f8;
  --metric-light: #bc9aff;
  --metric-dark: #8753d8;
}

.metric-coral {
  --metric-base: #fff5ef;
  --metric-edge: #fae4d9;
  --metric-glow: #ffece1;
  --metric-ring: #fae8df;
  --metric-light: #ffab8c;
  --metric-dark: #dd6a45;
}

.metric-teal {
  --metric-base: #eefaf9;
  --metric-edge: #d5eeee;
  --metric-glow: #dcf3f2;
  --metric-ring: #d9eeee;
  --metric-light: #67d6d4;
  --metric-dark: #238f94;
}

.metric-icon {
  display: inline-grid;
  width: 34px;
  height: 34px;
  flex: none;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--metric-light), var(--metric-dark));
  box-shadow: inset 0 1px 2px #ffffff59, 0 4px 8px var(--metric-glow);
  color: #fff;
  font-size: 15px;
}

.metric-copy {
  display: flex;
  min-width: 0;
  flex-direction: column-reverse;
  gap: 4px;
  margin: 0;
}

.metric-copy dd {
  color: #2a2640;
  font-size: clamp(16px, 1.62vw, 25px);
  font-variant-numeric: tabular-nums;
  font-weight: 760;
  line-height: 1.1;
  margin: 0;
  letter-spacing: -.035em;
}

.metric-copy dt {
  color: #67647c;
  font-size: 12px;
  line-height: 1.35;
}

.metric-echo {
  position: absolute;
  right: 2px;
  bottom: -10px;
  z-index: -1;
  transform: rotate(-12deg);
  color: var(--metric-dark);
  font-size: clamp(35px, 4vw, 58px);
  line-height: 1;
  opacity: .12;
}

.dashboard-panel {
  height: var(--dashboard-height);
  margin: 0;
  border: 1px solid #eae8f3;
  border-radius: 11px;
  background: #f8f7fc;
}

.activity-scroll {
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: #ddd7eb transparent;
}

.activity-list {
  display: grid;
  gap: 7px;
  list-style: none;
  margin: 0;
  padding: 9px;
}

.activity-row {
  display: flex;
  min-width: 0;
  min-height: 58px;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid #efedf5;
  border-radius: 8px;
  background: #fff;
  color: inherit;
}

.activity-row:hover,
.activity-row:focus-visible {
  border-color: #d9cdf8;
  background: #fdfbff;
  color: inherit;
}

.activity-icon {
  display: grid;
  width: 30px;
  height: 32px;
  flex: none;
  place-items: center;
  border-radius: 8px;
  background: linear-gradient(145deg, #86a9ff, #4c72e4);
  color: #fff;
  font-size: 15px;
}

.activity-main {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 4px;
}

.activity-primary,
.activity-meta {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}

.activity-name {
  overflow: hidden;
  color: #333047;
  font-size: 12px;
  font-weight: 680;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.activity-status {
  flex: none;
  padding: 1px 5px;
  border-radius: 5px;
  background: #f0eef5;
  color: #605971;
  font-size: 10px;
  line-height: 1.5;
}

.activity-status.done { background: #e8f7ed; color: #287148; }
.activity-status.running { background: #ede9ff; color: #5d3bc0; }
.activity-status.failed { background: #fff0ef; color: #a23c3c; }

.activity-meta {
  color: #6e6a82;
  font-size: 10px;
  line-height: 1.35;
}

.activity-meta time {
  flex: none;
  font-variant-numeric: tabular-nums;
}

.activity-progress {
  height: 3px;
  overflow: hidden;
  border-radius: 5px;
  background: #f1edf7;
}

.activity-progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #8c6bfb;
}

.workflow-list {
  display: grid;
  align-content: space-between;
  gap: 6px;
  list-style: none;
  padding: 10px 11px;
}

.workflow-row {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 9px;
}

.workflow-icon {
  position: relative;
  display: inline-grid;
  width: 27px;
  height: 27px;
  flex: none;
  place-items: center;
  border-radius: 50%;
  background: #ece9fc;
  color: #624bd1;
  font-size: 13px;
}

.workflow-row:not(:last-child) .workflow-icon::after {
  position: absolute;
  top: 28px;
  left: 50%;
  height: 25px;
  border-left: 1px solid #e9e3f3;
  content: "";
}

.workflow-main {
  display: grid;
  min-width: 0;
  gap: 3px;
}

.workflow-main h3 {
  margin: 0;
  color: #302b45;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.35;
}

.workflow-main p {
  color: #69647c;
  font-size: 11px;
  line-height: 1.35;
  margin: 0;
}

.workflow-links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.workflow-links a {
  padding: 2px 6px;
  border-radius: 5px;
  background: #eee9ff;
  color: #5336b5;
  font-size: 11px;
  line-height: 1.35;
}

.workflow-links a:hover,
.workflow-links a:focus-visible {
  background: #e2d7ff;
  color: #4c2eb0;
}

@media (min-width: 1380px) {
  .metric-tile { padding-inline: 15px; gap: 11px; }
  .metric-icon { width: 36px; height: 36px; font-size: 16px; }
  .activity-list { padding-inline: 11px; }
  .activity-row { padding-inline: 10px; }
  .workflow-list { padding-inline: 13px; }
}

@media (max-width: 1110px) {
  .home-dashboard { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dashboard-workflow { grid-column: 1 / -1; }
  .workflow-list {
    height: auto;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    padding: 13px;
  }
  .workflow-row .workflow-icon::after { display: none; }
}

@media (max-width: 680px) {
  .home-dashboard { --dashboard-height: 238px; grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .metric-grid { height: auto; grid-template-rows: repeat(2, minmax(82px, auto)); }
  .metric-copy dd { font-size: 19px; }
}

@media (max-width: 360px) {
  .workflow-list { grid-template-columns: minmax(0, 1fr); }
}
</style>
