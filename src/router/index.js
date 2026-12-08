import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'
import HomeView from '../views/HomeView.vue'
import PlaceholderView from '../views/PlaceholderView.vue'

// 左侧菜单项：与参考原型一致（后续可在此补充每个页面的具体功能）
export const menuItems = [
  { key: 'home', title: '首页', icon: 'home', route: '/' },
  { key: 'video-role', title: '视频AI角色', icon: 'user', route: '/video-role' },
  { key: 'service-template', title: '客服与模板', icon: 'appstore', route: '/service-template' },
  { key: 'ai-flow-video', title: 'AI流水视频', icon: 'video', route: '/ai-flow-video' },
  { key: 'ai-img-video', title: 'AI图生视频', icon: 'picture', route: '/ai-img-video' },
  { key: 'ai-voice-video', title: 'AI口播视频', icon: 'audio', route: '/ai-voice-video' },
  { key: 'ai-cut-video', title: 'AI智剪视频', icon: 'scissor', route: '/ai-cut-video' },
  { key: 'ai-product-video', title: 'AI产品视频', icon: 'shopping', route: '/ai-product-video' },
  { key: 'my-videos', title: '我的AI视频集', icon: 'folder', route: '/my-videos' },
  { key: 'video-publish', title: '视频发布', icon: 'upload', route: '/video-publish' },
  { key: 'compute-space', title: '算力刻画空间', icon: 'cloud', route: '/compute-space' },
  { key: 'app-manage', title: '应用管理', icon: 'setting', route: '/app-manage' }
]

const routes = [
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', name: 'home', component: HomeView, meta: { title: '首页' } },
      ...menuItems
        .filter((item) => item.route !== '/')
        .map((item) => ({
          path: item.route.slice(1),
          name: item.key,
          component: PlaceholderView,
          meta: { title: item.title }
        }))
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
