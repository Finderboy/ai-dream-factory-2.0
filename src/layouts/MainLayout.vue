<template>
  <a-layout class="app-layout" :class="{ 'asset-layout': isResponsiveWorkspace, 'mobile-menu-open': mobileMenuOpen }">
    <button v-if="mobileMenuOpen" type="button" class="mobile-backdrop" aria-label="关闭菜单" @click="mobileMenuOpen = false"></button>
    <a-layout-sider width="208" theme="light" class="app-sider">
      <div class="brand" @click="$router.push('/')">
        <span class="brand-star">✦</span>
        <span class="brand-name">摘星</span>
        <span class="brand-sub">AI梦工厂</span>
      </div>

      <!-- <div class="points-chip">
        <ThunderboltOutlined />
        <span>剩余算力</span>
        <strong>{{ accountInfo.points.toLocaleString() }}</strong>
      </div> -->

      <a-menu
        mode="inline"
        :selectedKeys="selectedKeys"
        :openKeys="openKeys"
        class="side-menu"
        @click="onMenuClick"
        @openChange="onOpenChange"
      >
        <template v-for="item in menuGroups" :key="item.key">
          <a-menu-item v-if="!item.children" :key="item.route">
            <component :is="iconMap[item.icon]" />
            <span>{{ item.title }}</span>
          </a-menu-item>
          <a-sub-menu v-else :key="item.key" @titleClick="onGroupTitleClick(item)">
            <template #icon><component :is="iconMap[item.icon]" /></template>
            <template #title>{{ item.title }}</template>
            <a-menu-item v-if="item.overview" :key="item.overview.route">{{ item.overview.title }}</a-menu-item>
            <a-menu-item v-for="child in item.children" :key="child.route">
              {{ child.title }}
            </a-menu-item>
          </a-sub-menu>
        </template>
      </a-menu>

      <div class="sider-foot">
        <div class="sf-line"><span class="dot" /> 系统运行正常</div>
        <div class="sf-sub">摘星AI · 企业专业版</div>
      </div>
    </a-layout-sider>

    <a-layout class="main-area">
      <a-layout-header class="app-header">
        <div class="header-left">
          <a-button
            v-if="isResponsiveWorkspace"
            type="text"
            class="mobile-menu-button"
            aria-label="打开菜单"
            :aria-expanded="mobileMenuOpen"
            @click="mobileMenuOpen = !mobileMenuOpen"
          ><MenuOutlined /></a-button>
          <a-breadcrumb>
            <a-breadcrumb-item>摘星AI梦工厂</a-breadcrumb-item>
            <a-breadcrumb-item v-if="groupName">
              <router-link v-if="groupOverview && currentPath !== groupOverview" :to="groupOverview">{{ groupName }}</router-link>
              <template v-else>{{ groupName }}</template>
            </a-breadcrumb-item>
            <a-breadcrumb-item>{{ pageTitle }}</a-breadcrumb-item>
          </a-breadcrumb>
        </div>
        <div class="header-right">
          <a-tooltip title="算力余额">
            <div class="header-points">
              <ThunderboltOutlined />
              <span>{{ accountInfo.points.toLocaleString() }}</span>
            </div>
          </a-tooltip>
          <a-badge dot>
            <a-button type="text" class="icon-btn"><BellOutlined /></a-button>
          </a-badge>
          <a-button type="primary" shape="round" size="small" @click="openLogin">
            登录
          </a-button>
        </div>
      </a-layout-header>
      <a-layout-content class="app-content">
        <router-view />
      </a-layout-content>
    </a-layout>

    <LoginModal v-model:open="loginOpen" />
  </a-layout>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  HomeOutlined,
  AppstoreOutlined,
  VideoCameraOutlined,
  PlayCircleOutlined,
  FolderOutlined,
  RocketOutlined,
  UserOutlined,
  ThunderboltOutlined,
  BellOutlined,
  MenuOutlined
} from '@ant-design/icons-vue'
import { menuGroups, flatMenuItems } from '../router'
import { accountInfo } from '../data/mock'
import LoginModal from '../components/LoginModal.vue'

const route = useRoute()
const router = useRouter()

const iconMap = {
  home: HomeOutlined,
  appstore: AppstoreOutlined,
  video: VideoCameraOutlined,
  play: PlayCircleOutlined,
  folder: FolderOutlined,
  rocket: RocketOutlined,
  user: UserOutlined
}

const currentPath = computed(() => '/' + route.path.split('/').filter(Boolean).join('/'))
const selectedKeys = computed(() => [currentPath.value])
const pageTitle = computed(() => route.meta.title || '首页')
const groupName = computed(() => route.meta.group || '')
const groupOverview = computed(() => route.meta.groupOverview)
const isResponsiveWorkspace = computed(() => route.meta.groupKey === 'assets' || ['home', 'prompt', 'scene'].includes(route.name))
const mobileMenuOpen = ref(false)

// 默认展开当前路由所属分组
const openKeys = ref([])
watch(
  currentPath,
  (path) => {
    mobileMenuOpen.value = false
    const current = flatMenuItems.find((i) => i.route === path)
    if (current?.parent && !openKeys.value.includes(current.parent.key)) {
      openKeys.value = [...openKeys.value, current.parent.key]
    }
  },
  { immediate: true }
)
const onOpenChange = (keys) => (openKeys.value = keys)

const onMenuClick = ({ key }) => {
  mobileMenuOpen.value = false
  return router.push(key)
}
const onGroupTitleClick = (group) => {
  if (group.overview && currentPath.value !== group.overview.route) router.push(group.overview.route)
}

const loginOpen = ref(false)
const openLogin = () => (loginOpen.value = true)
</script>

<style scoped>
.app-layout {
  min-height: 100vh;
}
.app-sider {
  background: #fff;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
}
.app-sider::-webkit-scrollbar,
.app-sider :deep(::-webkit-scrollbar) {
  display: none;
}
.app-sider {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.brand {
  height: 56px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 18px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.brand-star {
  font-size: 20px;
  color: var(--primary);
}
.brand-name {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 1px;
  color: var(--primary);
  font-style: italic;
}
.brand-sub {
  font-size: 14px;
  font-weight: 700;
  color: #33384d;
}
.points-chip {
  margin: 0 12px 10px;
  padding: 8px 12px;
  border-radius: 8px;
  background: linear-gradient(100deg, #f3efff, #f7f4ff);
  color: var(--primary-deep);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.points-chip strong {
  margin-left: auto;
  font-size: 14px;
}
.side-menu {
  border-right: 0;
  font-size: 13px;
  flex: 1;
  min-width: 0;
  overflow-x: hidden;
  overflow-y: auto;
  /* 保留滚动能力，但隐藏滚动条 */
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.side-menu::-webkit-scrollbar {
  display: none;
}
.side-menu :deep(.ant-menu-item),
.side-menu :deep(.ant-menu-submenu-title) {
  width: calc(100% - 16px);
  height: 38px;
  line-height: 38px;
  margin: 2px 8px;
}
.side-menu :deep(.ant-menu-item) {
  padding-left: 14px !important;
}
.side-menu :deep(.ant-menu-submenu-title) {
  padding-left: 14px !important;
}
.side-menu :deep(.ant-menu-sub .ant-menu-item) {
  padding-left: 42px !important;
  height: 34px;
  line-height: 34px;
  font-size: 12px;
}
.side-menu :deep(.ant-menu-item-selected) {
  background: #f3efff;
  border-radius: 6px;
  font-weight: 600;
}
.sider-foot {
  padding: 12px 18px 16px;
  font-size: 11px;
  color: var(--text-sub);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}
.sf-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.sf-line .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #52c41a;
}
.sf-sub {
  margin-top: 4px;
  color: #b0b4c2;
}
.main-area {
  background: var(--bg-page);
  min-width: 0;
}
.app-header {
  height: 56px;
  line-height: 56px;
  padding: 0 24px;
  background: #fff;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.header-left {
  display: flex;
  align-items: center;
  min-width: 0;
  font-size: 13px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
}
.header-points {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--primary);
  font-size: 13px;
  font-weight: 600;
  background: #f3efff;
  padding: 4px 12px;
  border-radius: 14px;
}
.icon-btn {
  font-size: 16px;
  color: var(--text-sub);
}
.header-right :deep(.ant-btn-primary) {
  min-width: 64px;
  height: 30px;
  font-size: 13px;
}
.app-content {
  padding: 20px 24px 32px;
}
.asset-layout .app-sider :deep(.ant-layout-sider-children) {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}
.asset-layout .header-points {
  line-height: 22px;
}
.asset-layout .side-menu :deep(.ant-menu-submenu-selected > .ant-menu-submenu-title) {
  color: var(--primary-deep);
}
.mobile-menu-button,
.mobile-backdrop {
  display: none;
}
@media (max-width: 720px) {
  .asset-layout .app-sider {
    position: fixed;
    z-index: 100;
    inset: 0 auto 0 0;
    transform: translateX(-100%);
    visibility: hidden;
  }
  .asset-layout.mobile-menu-open .app-sider {
    transform: translateX(0);
    visibility: visible;
  }
  .asset-layout .mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 99;
    border: 0;
    background: #29213866;
  }
  .asset-layout .mobile-menu-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-right: 5px;
  }
  .asset-layout .app-header { padding-inline: 10px 14px; }
  .asset-layout .app-content { padding: 15px 14px 24px; }
  .asset-layout .header-right { gap: 5px; }
  .asset-layout .header-points,
  .asset-layout .header-right :deep(.ant-badge),
  .asset-layout .header-left :deep(.ant-breadcrumb > ol > li:not(:last-child)) { display: none; }
}
</style>
