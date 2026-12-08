<template>
  <a-layout class="app-layout">
    <a-layout-sider width="200" theme="light" class="app-sider">
      <div class="brand" @click="$router.push('/')">
        <span class="brand-star">✦</span>
        <span class="brand-name">摘星</span>
        <span class="brand-sub">AI梦工厂</span>
      </div>
      <a-menu
        mode="inline"
        :selectedKeys="selectedKeys"
        class="side-menu"
        @click="onMenuClick"
      >
        <a-menu-item v-for="item in menuItems" :key="item.route">
          <component :is="iconMap[item.icon]" />
          <span>{{ item.title }}</span>
        </a-menu-item>
      </a-menu>
    </a-layout-sider>

    <a-layout class="main-area">
      <a-layout-header class="app-header">
        <div class="header-right">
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
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  HomeOutlined,
  UserOutlined,
  AppstoreOutlined,
  VideoCameraOutlined,
  PictureOutlined,
  AudioOutlined,
  ScissorOutlined,
  ShoppingOutlined,
  FolderOutlined,
  UploadOutlined,
  CloudOutlined,
  SettingOutlined
} from '@ant-design/icons-vue'
import { menuItems } from '../router'
import LoginModal from '../components/LoginModal.vue'

const route = useRoute()
const router = useRouter()

const iconMap = {
  home: HomeOutlined,
  user: UserOutlined,
  appstore: AppstoreOutlined,
  video: VideoCameraOutlined,
  picture: PictureOutlined,
  audio: AudioOutlined,
  scissor: ScissorOutlined,
  shopping: ShoppingOutlined,
  folder: FolderOutlined,
  upload: UploadOutlined,
  cloud: CloudOutlined,
  setting: SettingOutlined
}

const selectedKeys = computed(() => [
  '/' + route.path.split('/').filter(Boolean).join('/')
])

const onMenuClick = ({ key }) => router.push(key)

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
}
.brand {
  height: 56px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 18px;
  cursor: pointer;
  white-space: nowrap;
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
.side-menu {
  border-right: 0;
  font-size: 13px;
}
.side-menu :deep(.ant-menu-item) {
  height: 38px;
  line-height: 38px;
  margin: 2px 8px;
  padding-left: 14px !important;
}
.side-menu :deep(.ant-menu-item-selected) {
  background: #f3efff;
  border-radius: 6px;
  font-weight: 600;
}
.main-area {
  background: var(--bg-page);
}
.app-header {
  height: 56px;
  line-height: 56px;
  padding: 0 24px;
  background: transparent;
  display: flex;
  justify-content: flex-end;
}
.header-right :deep(.ant-btn) {
  min-width: 64px;
  height: 30px;
  font-size: 13px;
}
.app-content {
  padding: 4px 24px 32px;
}
</style>
