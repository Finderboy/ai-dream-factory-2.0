import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import HomeView from '../views/HomeView.vue'
import PlaceholderView from '../views/PlaceholderView.vue'
import PromptView from '../views/PromptView.vue'
import SceneView from '../views/SceneView.vue'
import BatchCreateView from '../views/BatchCreateView.vue'
import CreateRecordsView from '../views/CreateRecordsView.vue'
import VideoLibraryView from '../views/VideoLibraryView.vue'
import EditedLibraryView from '../views/EditedLibraryView.vue'
import AccountAuthView from '../views/AccountAuthView.vue'
import PublishTaskView from '../views/PublishTaskView.vue'
import PublishRecordsView from '../views/PublishRecordsView.vue'
import AssetOverviewView from '../views/AssetOverviewView.vue'
import KnowledgeView from '../views/KnowledgeView.vue'
import AssetRolesView from '../views/AssetRolesView.vue'
import AssetMaterialsView from '../views/AssetMaterialsView.vue'

export const menuGroups = [
  { key: 'home', title: '首页', icon: 'home', route: '/' },
  {
    key: 'assets',
    title: '我的 AI 资产',
    icon: 'appstore',
    // overview: { key: 'assets', title: '资产总览', route: '/assets' },
    children: [
      { key: 'knowledge', title: '企业知识库', route: '/knowledge' },
      { key: 'role', title: 'AI 角色', route: '/role' },
      { key: 'material', title: '我的素材库', route: '/material' },
      // { key: 'template', title: '视频模版', route: '/template', component: null }
    ]
  },
  {
    key: 'create',
    title: 'AI 视频创作',
    icon: 'video',
    children: [
      { key: 'prompt', title: '提示词智能体', route: '/prompt' },
      { key: 'scene', title: 'AI 视频场景', route: '/scene' },
      { key: 'batch', title: 'AI 视频批量创作任务', route: '/batch' },
      { key: 'records', title: 'AI 视频创作记录', route: '/records' }
    ]
  },
  {
    key: 'drama',
    title: 'AI 短剧 & 漫剧',
    icon: 'play',
    children: [
      { key: 'drama-create', title: '漫剧创作', route: '/drama-create' },
      // { key: 'drama-records', title: '漫剧创作记录', route: '/drama-records' }
    ]
  },
  { key: 'recreate', title: 'AI 视频二次创作', icon: 'scissors', route: '/recreate' },
  {
    key: 'library',
    title: '我的视频集',
    icon: 'folder',
    children: [
      { key: 'videos', title: 'AI 视频集', route: '/videos' },
      { key: 'edited', title: '剪辑视频集', route: '/edited' }
    ]
  },
  {
    key: 'matrix',
    title: '矩阵营销',
    icon: 'rocket',
    children: [
      { key: 'auth', title: '账户授权', route: '/auth' },
      { key: 'publish', title: '发布任务', route: '/publish' },
      { key: 'publish-records', title: '发布记录', route: '/publish-records' },
      { key: 'download', title: '客户端下载', route: '/download', component: null }
    ]
  },
  {
    key: 'user',
    title: '用户中心',
    icon: 'user',
    children: [
      { key: 'profile', title: '个人中心', route: '/profile', component: null },
      { key: 'benefits', title: '权益明细', route: '/benefits', component: null },
      { key: 'usage', title: '消耗算力明细', route: '/usage', component: null }
    ]
  }
]

// 扁平化，便于生成路由与查找
export const flatMenuItems = menuGroups.flatMap((g) =>
  g.children ? [g.overview, ...g.children].filter(Boolean).map((c) => ({ ...c, parent: g })) : [g]
)

const DramaProjectsView = () => import('../views/DramaProjectsView.vue')

// 已实现的页面组件映射
const implementedComponents = {
  assets: AssetOverviewView,
  knowledge: KnowledgeView,
  role: AssetRolesView,
  material: AssetMaterialsView,
  prompt: PromptView,
  scene: SceneView,
  batch: BatchCreateView,
  records: CreateRecordsView,
  'drama-create': DramaProjectsView,
  'drama-records': DramaProjectsView,
  videos: VideoLibraryView,
  edited: EditedLibraryView,
  auth: AccountAuthView,
  publish: PublishTaskView,
  'publish-records': PublishRecordsView
}

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', name: 'home', component: HomeView, meta: { title: '首页' } },
      ...flatMenuItems
        .filter((item) => item.route !== '/')
        .map((item) => ({
          path: item.route.slice(1),
          name: item.key,
          component: implementedComponents[item.key] || PlaceholderView,
          meta: {
            title: item.title,
            group: item.parent?.title || '',
            groupOverview: item.parent?.overview?.route,
            groupKey: item.parent?.key
          }
        }))
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
