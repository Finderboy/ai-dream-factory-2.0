<template>
  <div class="page">
    <PageHeader title="AI 视频场景" tag="创作输入" tag-color="#7c5cff"
      desc="选择角色、图片与提示词作为视频生成的匹配来源，并约定视频尺寸、知识库组与关键词。" />

    <a-row :gutter="16">
      <!-- 左：场景配置 -->
      <a-col :span="17">
        <div class="config-card">
          <!-- 提示词来源 -->
          <div class="cfg-section">
            <div class="cfg-head"><span class="step-no">1</span><h3>提示词</h3><span class="cfg-hint">驱动视频生成的核心文案</span></div>
            <div class="prompt-source">
              <a-textarea v-model:value="scene.prompt" :rows="3" placeholder="粘贴或选择一条提示词…" />
              <div class="ps-bottom">
                <a-button size="small" @click="goPrompt"><BulbOutlined /> 从提示词库选择</a-button>
                <span class="ps-count">{{ scene.prompt.length }} 字</span>
              </div>
            </div>
          </div>

          <!-- 角色 -->
          <div class="cfg-section">
            <div class="cfg-head"><span class="step-no">2</span><h3>AI 角色</h3><span class="cfg-hint">选择出镜人物，可定制公共角色</span></div>
            <a-select
              v-if="customAssetRoles.length"
              class="asset-picker"
              :value="selectedCustomRole"
              :options="customRoleOptions"
              placeholder="从我的角色中选择"
              aria-label="从我的角色中选择"
              show-search
              option-filter-prop="label"
              @change="scene.roleId = $event"
            />
            <div class="role-grid">
              <button v-for="r in visibleRoles" :key="r.id" type="button" class="role-item" :class="{ selected: scene.roleId === r.id }" :aria-pressed="scene.roleId === r.id" @click="scene.roleId = r.id">
                <div class="ri-photo" :style="{ background: r.bg }">
                  <img v-if="roleImage(r)" :src="roleImage(r)" alt="">
                  <span v-else-if="r.emoji">{{ r.emoji }}</span>
                  <UserOutlined v-else />
                </div>
                <div class="ri-name">{{ r.name }}</div>
                <div class="ri-type">{{ r.type }}</div>
                <div v-if="scene.roleId === r.id" class="ri-check"><CheckOutlined /></div>
              </button>
              <router-link class="role-add" :to="{ name: 'role' }">
                <PlusOutlined /><span>定制角色</span>
              </router-link>
            </div>
          </div>

          <!-- 图片 / 场景 -->
          <div class="cfg-section">
            <div class="cfg-head"><span class="step-no">3</span><h3>图片 / 场景</h3><span class="cfg-hint">作为画面风格的匹配来源</span></div>
            <a-select
              v-if="imageAssets.length"
              v-model:value="scene.materialIds"
              class="asset-picker"
              :options="imageAssetOptions"
              mode="multiple"
              placeholder="从我的素材库选择图片"
              aria-label="从我的素材库选择图片"
              option-filter-prop="label"
            />
            <div class="scene-grid">
              <button v-for="s in scenePresets" :key="s.id" type="button" class="scene-item" :class="{ selected: scene.sceneIds.includes(s.id) }" :aria-pressed="scene.sceneIds.includes(s.id)" @click="toggleScene(s.id)">
                <div class="si-cover" :style="{ background: s.cover }"><span>{{ s.emoji }}</span></div>
                <div class="si-name">{{ s.name }}</div>
                <div v-if="scene.sceneIds.includes(s.id)" class="si-check"><CheckOutlined /></div>
              </button>
              <button v-for="item in chosenImages" :key="item.id" type="button" class="scene-item selected" :aria-label="`移除${item.name}`" @click="scene.materialIds = scene.materialIds.filter(id => id !== item.id)">
                <div class="si-cover">
                  <img v-if="materialImage(item)" :src="materialImage(item)" alt="">
                  <PictureOutlined v-else />
                </div>
                <div class="si-name">{{ item.name }}</div>
                <div class="si-check"><CheckOutlined /></div>
              </button>
              <router-link class="scene-add" :to="{ name: 'material' }">
                <PlusOutlined /><span>添加素材</span>
              </router-link>
            </div>
          </div>
        </div>
      </a-col>

      <!-- 右：生成参数 -->
      <a-col :span="7">
        <div class="param-card">
          <div class="pc-head"><h3>生成参数</h3><span class="pc-sub">约定创作匹配规则</span></div>

          <div class="form-item">
            <label>视频尺寸</label>
            <div class="size-options">
              <button v-for="s in sizes" :key="s.value" class="size-btn" :class="{ active: scene.size === s.value }" @click="scene.size = s.value">
                <span class="sb-icon" :class="s.cls" /><span>{{ s.label }}</span>
              </button>
            </div>
          </div>

          <div class="form-item">
            <label>知识库组</label>
            <a-select v-model:value="scene.knowledgeId" placeholder="选择知识库组" style="width: 100%">
              <a-select-option v-for="k in assetKnowledgeGroups" :key="k.id" :value="k.id">{{ k.name }}</a-select-option>
            </a-select>
            <div class="fi-hint">
              用于匹配企业介绍、产品卖点等内容
              <router-link :to="{ name: 'knowledge' }">管理知识库</router-link>
            </div>
          </div>

          <div class="form-item">
            <label>关键词</label>
            <a-select v-model:value="scene.keywords" mode="tags" placeholder="输入关键词后回车" style="width: 100%" :tokenSeparators="[',']">
              <a-select-option v-for="k in keywordOptions" :key="k">{{ k }}</a-select-option>
            </a-select>
            <div class="fi-hint">提升生成结果的精准度</div>
          </div>

          <div class="form-item">
            <label>视频时长</label>
            <a-slider v-model:value="scene.duration" :min="5" :max="60" :step="5" />
            <div class="duration-val">{{ scene.duration }} 秒</div>
          </div>

          <div class="cost-box">
            <div class="cb-row"><span>预计消耗算力</span><strong>380 点 / 条</strong></div>
            <div class="cb-hint"><ThunderboltOutlined /> 按实际生成结果扣除</div>
          </div>

          <a-button type="primary" block size="large" @click="saveScene">
            <CheckOutlined /> 保存场景配置
          </a-button>
          <a-button block class="preview-btn" @click="message.info('演示：预览场景匹配效果')">预览匹配效果</a-button>
        </div>
      </a-col>
    </a-row>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  BulbOutlined, PlusOutlined, CheckOutlined, ThunderboltOutlined, PictureOutlined, UserOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { scenePresets } from '../data/mock'
import { assetKnowledgeGroups, assetMaterials, customAssetRoles, publicAssetRoles, useAssetFileUrls } from '../data/assetStore'

const route = useRoute()
const router = useRouter()
const scene = reactive({
  prompt: sessionStorage.getItem('dreamfactory_prompt') || '美妆新品 30 秒口播：产品特写 + 人物讲解 + 场景化演绎，节奏明快，色调温暖。',
  roleId: publicAssetRoles[0]?.id,
  sceneIds: [1],
  materialIds: [],
  size: '9:16',
  knowledgeId: assetKnowledgeGroups.value[0]?.id,
  keywords: ['美妆', '新品', '种草'],
  duration: 30
})

const roles = computed(() => [...publicAssetRoles, ...customAssetRoles.value])
const selectedCustomRole = computed(() => customAssetRoles.value.find(({ id }) => id === scene.roleId)?.id)
const visibleRoles = computed(() => roles.value.filter((role) =>
  publicAssetRoles.includes(role) || role.id === selectedCustomRole.value
))
const customRoleOptions = computed(() => customAssetRoles.value.map(({ id, name }) => ({ value: id, label: name })))
const imageAssets = computed(() => assetMaterials.value.filter(({ type }) => type === 'image'))
const imageAssetOptions = computed(() => imageAssets.value.map(({ id, name }) => ({ value: id, label: name })))
const chosenImages = computed(() => imageAssets.value.filter(({ id }) => scene.materialIds.includes(id)))
const roleUrls = useAssetFileUrls(visibleRoles)
const materialUrls = useAssetFileUrls(chosenImages)
const roleImage = (role) => roleUrls.value[role.blobId] || role.image
const materialImage = (item) => materialUrls.value[item.blobId] || item.src

watch(() => route.query, ({ role, material, knowledge }) => {
  if (roles.value.some(({ id }) => id === role)) scene.roleId = role
  if (assetKnowledgeGroups.value.some(({ id }) => id === knowledge)) scene.knowledgeId = knowledge
  if (imageAssets.value.some(({ id }) => id === material) && !scene.materialIds.includes(material)) {
    scene.materialIds.push(material)
  }
}, { immediate: true })

const sizes = [
  { value: '9:16', label: '竖屏 9:16', cls: 'vertical' },
  { value: '16:9', label: '横屏 16:9', cls: 'horizontal' },
  { value: '1:1', label: '方形 1:1', cls: 'square' }
]
const keywordOptions = ['美妆', '新品', '种草', '母婴', '口播', '剧情', '品牌']

const toggleScene = (id) => {
  const i = scene.sceneIds.indexOf(id)
  if (i >= 0) scene.sceneIds.splice(i, 1)
  else scene.sceneIds.push(id)
}
const goPrompt = () => router.push('/prompt')
const saveScene = () => {
  sessionStorage.setItem('dreamfactory_scene', JSON.stringify(scene))
  message.success('场景配置已保存，可前往「批量创作」发起任务')
  router.push('/batch')
}
</script>

<style scoped>
.page { max-width: 1440px; margin: 0 auto; }
.config-card, .param-card { background: #fff; border: 1px solid var(--border); border-radius: 12px; }
.config-card { padding: 6px 20px 20px; }
.cfg-section { padding: 18px 0; border-bottom: 1px solid var(--border); }
.cfg-section:last-child { border-bottom: 0; padding-bottom: 4px; }
.cfg-head { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.step-no { width: 22px; height: 22px; border-radius: 50%; background: #f3efff; color: var(--primary); font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.cfg-head h3 { margin: 0; font-size: 15px; font-weight: 700; }
.cfg-hint { font-size: 11px; color: var(--text-sub); margin-left: 4px; }
.prompt-source :deep(textarea) { border-radius: 8px; }
.ps-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.ps-count { font-size: 11px; color: var(--text-sub); }

.asset-picker { width: 100%; margin-bottom: 10px; }
.role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); gap: 10px; }
.role-item { position: relative; text-align: center; cursor: pointer; padding: 6px; border: 2px solid transparent; border-radius: 10px; transition: all 0.15s; color: inherit; background: transparent; min-width: 0; }
.role-item:hover { background: #faf8ff; }
.role-item.selected { border-color: var(--primary); background: #f7f4ff; }
.ri-photo { height: 76px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 34px; overflow: hidden; background: #f3edfc; }
.ri-name { font-size: 12px; font-weight: 600; margin-top: 6px; }
.ri-type { font-size: 10px; color: var(--text-sub); }
.ri-check, .si-check { position: absolute; top: 4px; right: 4px; width: 18px; height: 18px; border-radius: 50%; background: var(--primary); color: #fff; font-size: 10px; display: flex; align-items: center; justify-content: center; }
.role-add, .scene-add { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border: 1px dashed #d8dbe5; border-radius: 10px; color: #a0a5b5; font-size: 11px; cursor: pointer; min-height: 100px; }
.role-add:hover, .scene-add:hover { border-color: var(--primary); color: var(--primary); }
.role-add .anticon, .scene-add .anticon { font-size: 18px; }

.scene-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(124px, 1fr)); gap: 10px; }
.scene-item { position: relative; cursor: pointer; padding: 5px; border: 2px solid transparent; border-radius: 10px; transition: all 0.15s; color: inherit; background: transparent; min-width: 0; }
.scene-item:hover { background: #faf8ff; }
.scene-item.selected { border-color: var(--primary); background: #f7f4ff; }
.si-cover { height: 66px; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-size: 28px; overflow: hidden; background: #f3edfc; }
.ri-photo img, .si-cover img { width: 100%; height: 100%; object-fit: cover; }
.ri-photo img { object-position: center 35%; }
.si-name { font-size: 11px; margin-top: 5px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.scene-add { min-height: 92px; }

.param-card { padding: 20px; position: sticky; top: 16px; }
.pc-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 20px; }
.pc-head h3 { margin: 0; font-size: 16px; font-weight: 700; }
.pc-sub { font-size: 11px; color: var(--text-sub); }
.form-item { margin-bottom: 20px; }
.form-item label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 10px; }
.size-options { display: flex; gap: 8px; }
.size-btn { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border: 1px solid var(--border); border-radius: 8px; background: #fff; font-size: 11px; cursor: pointer; color: #5a5f72; }
.size-btn.active { border-color: var(--primary); color: var(--primary); background: #f7f4ff; font-weight: 600; }
.sb-icon { display: block; background: #d8dbe5; border-radius: 2px; }
.size-btn.active .sb-icon { background: var(--primary); }
.sb-icon.vertical { width: 14px; height: 22px; }
.sb-icon.horizontal { width: 24px; height: 14px; }
.sb-icon.square { width: 18px; height: 18px; }
.fi-hint { font-size: 11px; color: var(--text-sub); margin-top: 6px; }
.fi-hint a { display: inline-block; color: var(--primary-deep); margin-left: 6px; }
.duration-val { text-align: right; font-size: 12px; color: var(--primary); font-weight: 600; margin-top: -6px; }
.cost-box { background: #faf8ff; border: 1px solid #efe9ff; border-radius: 8px; padding: 12px 14px; margin-bottom: 16px; }
.cb-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; }
.cb-row strong { color: var(--primary-deep); font-size: 14px; }
.cb-hint { font-size: 10px; color: var(--text-sub); margin-top: 6px; }
.preview-btn { margin-top: 10px; }
</style>
