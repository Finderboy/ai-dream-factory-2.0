<template>
  <main v-if="draft" class="drama-editor" aria-labelledby="drama-project-title">
    <PageBreadcrumb />
    <header class="editor-bar">
      <div class="editor-heading">
        <RouterLink class="back-link" :to="listLocation">
          <ArrowLeftOutlined aria-hidden="true" /> 项目列表
        </RouterLink>
        <h1 id="drama-project-title">{{ draft.name }}</h1>
      </div>
      <div class="editor-actions">
        <span v-if="isNew || hasChanges" class="save-state" role="status">{{ isNew ? '新建项目' : '有未保存修改' }}</span>
        <a-button type="primary" :loading="saving" @click="saveProject">
          <template #icon><SaveOutlined aria-hidden="true" /></template>
          保存项目
        </a-button>
      </div>
    </header>

    <DramaWorkspace :key="draft.id" :project="draft" :show-tour-on-create="isNew" />
  </main>

  <main v-else class="asset-page drama-projects">
    <PageHeader :title="pageTitle">
      <template v-if="!projectId && projects.length" #actions>
        <a-button type="primary" @click="createOpen = true">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          创建项目
        </a-button>
      </template>
    </PageHeader>

    <a-alert v-if="loadFailed" class="load-alert" type="error" show-icon message="暂时无法读取本地项目。" />

    <section v-if="projectId" class="asset-panel missing-project">
      <a-empty :description="isNew ? '新建项目尚未保存' : '找不到该项目'">
        <RouterLink class="back-link" :to="listLocation"><ArrowLeftOutlined aria-hidden="true" /> 返回项目列表</RouterLink>
      </a-empty>
    </section>

    <section v-else class="asset-panel project-library" aria-labelledby="drama-list-title">
      <div class="library-toolbar">
        <div class="library-heading">
          <h2 id="drama-list-title">项目列表</h2>
          <span class="project-count">{{ projects.length }} 个项目</span>
        </div>
        <a-input-search v-if="projects.length" v-model:value="keyword" class="project-search"
          placeholder="搜索项目名称" aria-label="搜索项目名称" allow-clear />
      </div>

      <div v-if="!projects.length" class="project-start">
        <div class="project-start-copy">
          <h3>{{ loadFailed ? '创建漫剧项目' : '还没有漫剧项目' }}</h3>
          <p>设置画面比例和风格，开始编辑剧本与分镜。</p>
          <a-button type="primary" @click="createOpen = true">
            <template #icon><PlusOutlined aria-hidden="true" /></template>
            创建项目
          </a-button>
        </div>
        <div class="project-start-visual"><img src="/assets/home/launch-drama.webp" alt="" /></div>
      </div>

      <a-empty v-else-if="!filteredProjects.length" class="missing-project" description="没有符合条件的项目" />

      <div v-else class="project-grid">
        <article v-for="project in filteredProjects" :key="project.id" class="drama-project-card">
          <RouterLink :to="{ name: route.name, query: { project: project.id } }" class="project-card-link">
            <div class="project-card-cover">
              <img :src="getDramaProjectCover(project) || '/assets/home/launch-drama.webp'" alt="" loading="lazy" />
              <span class="project-ratio">{{ project.ratio }}</span>
            </div>
            <div class="project-card-content">
              <div class="project-card-heading">
                <h3 :title="project.name">{{ project.name }}</h3>
                <span class="project-status" :class="{ completed: project.episodes.every(({ output }) => output) }">{{ projectStatus(project) }}</span>
              </div>
              <div class="project-card-meta">
                <span>{{ project.episodes.length }} 集 · {{ styleLabel(project.style) }}</span>
                <span>{{ formatDramaTime(project.updatedAt) }}</span>
              </div>
              <div class="project-card-action">打开项目 <ArrowRightOutlined aria-hidden="true" /></div>
            </div>
          </RouterLink>
        </article>
      </div>
    </section>

    <DramaProjectDialog v-model:open="createOpen" @create="startProject" />
  </main>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate, RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowLeftOutlined, ArrowRightOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons-vue'
import { message, Modal } from 'ant-design-vue'
import DramaProjectDialog from '../components/DramaProjectDialog.vue'
import DramaWorkspace from '../components/DramaWorkspace.vue'
import PageBreadcrumb from '../components/PageBreadcrumb.vue'
import PageHeader from '../components/PageHeader.vue'
import {
  createDramaProject,
  dramaStyles,
  formatDramaTime,
  getDramaProjectCover,
  readDramaProjects,
  saveDramaProject
} from '../data/dramaWorkspace'

const route = useRoute()
const router = useRouter()
const projects = ref([])
const draft = ref(null)
const pendingProject = shallowRef(null)
const cleanSnapshot = ref('')
const createOpen = ref(false)
const keyword = ref('')
const saving = ref(false)
const loadFailed = ref(false)

const projectId = computed(() => typeof route.query.project === 'string' ? route.query.project : '')
const isNew = computed(() => projectId.value === 'new')
const pageTitle = computed(() => route.meta.title || '漫剧创作')
const listLocation = computed(() => ({ name: route.name }))
const hasChanges = computed(() => draft.value && JSON.stringify(draft.value) !== cleanSnapshot.value)
const filteredProjects = computed(() => {
  const name = keyword.value.trim().toLowerCase()
  return projects.value.filter((project) => project.name.toLowerCase().includes(name))
})

function styleLabel(style) {
  return dramaStyles.find(({ id }) => id === style)?.label || '自定义风格'
}

function projectStatus(project) {
  if (project.episodes.every(({ output }) => output)) return '已合成'
  return project.episodes.some(({ script, shots, assets }) =>
    script.trim() || shots.length || Object.values(assets).some((items) => items.length)
  ) ? '创作中' : '草稿'
}

watch([() => route.name, projectId], ([, id]) => {
  createOpen.value = false
  loadFailed.value = false
  try {
    projects.value = readDramaProjects()
  } catch {
    projects.value = []
    loadFailed.value = true
  }
  const project = isNew.value ? pendingProject.value : projects.value.find((item) => item.id === id)
  cleanSnapshot.value = project ? JSON.stringify(project) : ''
  draft.value = project ? JSON.parse(cleanSnapshot.value) : null
  if (!isNew.value) pendingProject.value = null
}, { immediate: true })

function startProject(settings) {
  pendingProject.value = createDramaProject(settings)
  createOpen.value = false
  keyword.value = ''
  router.push({ name: route.name, query: { project: 'new' } })
}

function confirmDiscard() {
  if (!hasChanges.value) return true
  return new Promise((resolve) => {
    Modal.confirm({
      title: '放弃未保存的修改？',
      okText: '放弃修改',
      okType: 'danger',
      cancelText: '继续编辑',
      onOk: () => resolve(true),
      onCancel: () => resolve(false)
    })
  })
}

onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate((to, from) => (to.name === from.name && to.query.project === from.query.project) || confirmDiscard())

async function saveProject() {
  if (saving.value || !draft.value) return
  saving.value = true
  try {
    saveDramaProject(draft.value)
    cleanSnapshot.value = JSON.stringify(draft.value)
    message.success('项目已保存到列表')
    await router.replace(listLocation.value)
  } catch {
    message.error('保存失败，请检查浏览器存储空间后重试。')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.drama-editor {
  max-width: 1660px;
  margin: 0 auto;
}
.editor-bar,
.editor-heading,
.editor-actions,
.library-toolbar,
.library-heading,
.project-card-heading,
.project-card-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.editor-bar,
.library-toolbar,
.project-card-heading,
.project-card-meta { justify-content: space-between; }
.editor-bar {
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.editor-heading { flex-wrap: wrap; }
.editor-heading h1 {
  margin: 0;
  font-size: clamp(20px, 2vw, 26px);
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.back-link,
.project-card-action {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--primary-deep);
  font-size: 13px;
  font-weight: 650;
}
.back-link { white-space: nowrap; }
.save-state { color: #726a87; font-size: 12px; }
.load-alert { margin-bottom: 12px; }
.project-library { padding: 20px; }
.library-toolbar { flex-wrap: wrap; margin-bottom: 16px; }
.library-heading h2 { margin: 0; font-size: 17px; }
.project-count { color: #726a87; font-size: 13px; }
.project-search { width: min(230px, 100%); }
.project-start {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  align-items: stretch;
  min-height: 240px;
  border: 1px solid #e9e2fa;
  border-radius: 14px;
  overflow: hidden;
  background: #f6f3ff;
}
.project-start-copy {
  align-self: center;
  padding: clamp(20px, 3.5vw, 48px);
}
.project-start h3 { margin: 0; font-size: clamp(22px, 2.4vw, 32px); }
.project-start p { margin: 8px 0 18px; color: #655e7d; line-height: 1.65; }
.project-start-visual { position: relative; }
.project-start-visual img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 38%; }
.missing-project { padding: 40px 16px; }
.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));
  gap: 16px;
}
.drama-project-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid #ebe7f3;
  border-radius: 12px;
  transition: border-color .18s, box-shadow .18s;
}
.drama-project-card:hover,
.drama-project-card:focus-within { border-color: #b8a5fd; box-shadow: 0 5px 16px #38246610; }
.project-card-link { display: block; color: inherit; }
.project-card-link:hover { color: inherit; }
.project-card-link:focus-visible { outline: 2px solid var(--primary-deep); outline-offset: -2px; }
.project-card-cover { position: relative; aspect-ratio: 16 / 8; background: #eedfff; overflow: hidden; }
.project-card-cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
.project-ratio {
  position: absolute;
  right: 9px;
  bottom: 9px;
  padding: 3px 7px;
  border-radius: 5px;
  color: #fff;
  background: #211635ca;
  font-size: 11px;
}
.project-card-content { padding: 12px; }
.project-card-heading h3 { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; }
.project-status { flex: none; padding: 3px 7px; border-radius: 5px; background: #f1ecfc; color: #664d9d; font-size: 11px; }
.project-status.completed { background: #e9f7ec; color: #287042; }
.project-card-meta { flex-wrap: wrap; gap: 3px 8px; margin-top: 7px; font-size: 12px; color: #726a87; }
.project-card-action { margin-top: 11px; }
@media (max-width: 620px) {
  .project-library { padding: 14px; }
  .project-start { grid-template-columns: 1fr; }
  .project-start-visual { height: 165px; }
  .editor-bar { align-items: flex-start; }
}
</style>
