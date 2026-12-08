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

// 左侧菜单：按《系统架构1_整理版.docx》的功能菜单总表重构
// groups: 分组菜单；children 中的 component 为 null 表示暂用占位页
export const menuGroups = [
  { key: 'home', title: '首页', icon: 'home', route: '/' },
  {
    key: 'assets',
    title: '我的 AI 资产',
    icon: 'appstore',
    children: [
      { key: 'knowledge', title: '企业知识库', route: '/knowledge', component: null },
      { key: 'role', title: 'AI 角色', route: '/role', component: null },
      { key: 'material', title: '我的素材库', route: '/material', component: null },
      { key: 'template', title: '视频模版', route: '/template', component: null }
    ]
  },
  {
    key: 'create',
    title: 'AI 视频创作',
    icon: 'video',
    children: [
      { key: 'prompt', title: 'AI 视频提示词', route: '/prompt' },
      { key: 'scene', title: 'AI 视频场景', route: '/scene' },
      { key: 'batch', title: '批量创作', route: '/batch' },
      { key: 'records', title: 'AI 视频创作记录', route: '/records' }
    ]
  },
  {
    key: 'drama',
    title: 'AI 短剧 & 漫剧',
    icon: 'play',
    children: [
      { key: 'drama-create', title: '漫剧创作', route: '/drama-create', component: null },
      { key: 'drama-records', title: '漫剧创作记录', route: '/drama-records', component: null },
      { key: 'recreate', title: 'AI 视频二次创作', route: '/recreate', component: null }
    ]
  },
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
  g.children ? g.children.map((c) => ({ ...c, parent: g })) : [g]
)

// 已实现的页面组件映射
const implementedComponents = {
  prompt: PromptView,
  scene: SceneView,
  batch: BatchCreateView,
  records: CreateRecordsView,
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
          meta: { title: item.title, group: item.parent?.title || '' }
        }))
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
