<template>
  <div class="asset-page roles-page">
    <PageHeader title="AI 角色" desc="选择公共角色，或上传人物照片创建专属角色，用于 AI 视频创作。">
      <template #actions>
        <a-button type="primary" @click="openEditor()">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          定制角色
        </a-button>
      </template>
    </PageHeader>

    <a-tabs v-model:activeKey="activeTab" class="role-tabs" @change="resetFilters">
      <a-tab-pane v-for="tab in tabs" :key="tab.key">
        <template #tab>
          <component :is="tab.icon" aria-hidden="true" />
          {{ tab.label }}
          <span class="tab-count">{{ tab.count }}</span>
        </template>
      </a-tab-pane>
    </a-tabs>

    <div class="role-toolbar">
      <div class="role-categories" role="group" aria-label="角色分类">
        <button
          v-for="option in categoryFilters"
          :key="option.id"
          type="button"
          class="role-category-filter"
          :class="{ 'category-active': category === option.id }"
          :aria-pressed="category === option.id"
          @click="category = option.id"
        >
          {{ option.label }}
        </button>
        <a-button type="text" class="role-category-manager" @click="openCategoryManager">
          <template #icon><FolderOpenOutlined aria-hidden="true" /></template>
          管理分类
        </a-button>
      </div>
      <a-input
        v-model:value="keyword"
        allow-clear
        placeholder="搜索角色名称"
        aria-label="搜索角色名称"
        class="role-search"
      >
        <template #prefix><SearchOutlined /></template>
      </a-input>
    </div>

    <div v-if="filteredRoles.length" class="role-gallery">
      <article v-for="role in filteredRoles" :key="role.id" class="role-card">
        <div class="role-cover" :data-category="role.category">
          <button class="role-cover-button" type="button" :aria-label="'查看角色 ' + role.name" @click="selectedRoleId = role.id">
            <img v-if="roleImage(role)" :src="roleImage(role)" alt="" @error="markBrokenImage(roleImage(role))" />
            <UserOutlined v-else class="role-cover-placeholder" />
          </button>
          <span class="role-tag">{{ categoryLabel(role.category) }}</span>
          <button
            v-if="isPublicRole(role)"
            type="button"
            class="role-favorite"
            :class="{ favorited: isFavorite(role.id) }"
            :aria-pressed="isFavorite(role.id)"
            :aria-label="(isFavorite(role.id) ? '取消收藏 ' : '收藏 ') + role.name"
            @click="toggleFavorite(role.id)"
          >
            <HeartFilled v-if="isFavorite(role.id)" />
            <HeartOutlined v-else />
          </button>
        </div>
        <div class="role-card-body">
          <div class="role-card-heading">
            <h2>{{ role.name }}</h2>
            <span>{{ role.type }}</span>
          </div>
          <p>{{ role.description || (role.source ? '定制自' + role.source : '专属角色') }}</p>
          <div class="role-card-actions">
            <a-button v-if="isPublicRole(role)" size="small" @click="openEditor({ source: role })">
              定制同款
            </a-button>
            <a-button v-else size="small" @click="openEditor({ role })">编辑角色</a-button>
            <a-button type="link" size="small" @click="useRole(role)">
              用于创作 <ArrowRightOutlined aria-hidden="true" />
            </a-button>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="asset-panel asset-empty role-empty">
      <a-empty :description="emptyText">
        <a-button v-if="hasFilters" @click="resetFilters">清除筛选</a-button>
        <a-button v-else-if="activeTab === 'mine'" type="primary" @click="openEditor()">定制角色</a-button>
        <a-button v-else-if="activeTab === 'favorite'" type="primary" @click="activeTab = 'public'">
          浏览公共角色
        </a-button>
      </a-empty>
    </div>

    <a-drawer
      :open="Boolean(selectedRole)"
      title="角色详情"
      width="min(440px, 100vw)"
      @close="selectedRoleId = null"
    >
      <template v-if="selectedRole">
        <div class="role-cover detail-photo" :data-category="selectedRole.category">
          <img
            v-if="roleImage(selectedRole)"
            :src="roleImage(selectedRole)"
            alt=""
            @error="markBrokenImage(roleImage(selectedRole))"
          />
          <UserOutlined v-else class="role-cover-placeholder" />
        </div>
        <h2 class="detail-name">{{ selectedRole.name }}</h2>
        <dl class="detail-list">
          <div><dt>人物类型</dt><dd>{{ selectedRole.type }}</dd></div>
          <div><dt>角色分类</dt><dd>{{ categoryLabel(selectedRole.category) }}</dd></div>
          <div><dt>角色来源</dt><dd>{{ selectedRole.source || (isPublicRole(selectedRole) ? '公共角色' : '我的角色') }}</dd></div>
          <div v-if="selectedRole.updatedAt"><dt>更新日期</dt><dd>{{ selectedRole.updatedAt }}</dd></div>
        </dl>
        <section v-if="selectedRole.description" class="detail-description">
          <h3>角色介绍</h3>
          <p>{{ selectedRole.description }}</p>
        </section>
        <div class="detail-actions">
          <a-button type="primary" @click="useRole(selectedRole)">用于创作</a-button>
          <template v-if="isPublicRole(selectedRole)">
            <a-button @click="editFromDetails({ source: selectedRole })">定制同款</a-button>
            <a-button @click="toggleFavorite(selectedRole.id)">
              {{ isFavorite(selectedRole.id) ? '取消收藏' : '收藏' }}
            </a-button>
          </template>
          <template v-else>
            <a-button @click="editFromDetails({ role: selectedRole })">编辑</a-button>
            <a-popconfirm
              title="删除此角色？"
              ok-text="删除"
              cancel-text="取消"
              :ok-button-props="{ danger: true }"
              @confirm="deleteRole(selectedRole)"
            >
              <a-button danger><DeleteOutlined aria-hidden="true" /> 删除</a-button>
            </a-popconfirm>
          </template>
        </div>
      </template>
    </a-drawer>

    <a-modal
      :open="editorOpen"
      :title="editorTitle"
      :width="564"
      ok-text="保存角色"
      cancel-text="取消"
      :confirm-loading="saving"
      :mask-closable="false"
      :closable="!saving"
      :keyboard="!saving"
      :cancel-button-props="{ disabled: saving }"
      @ok="saveRole"
      @cancel="closeEditor"
    >
      <a-form layout="vertical" class="role-form" :disabled="saving" @finish="saveRole">
        <a-form-item label="人物照片" required :validate-status="errors.image ? 'error' : ''" :help="errors.image">
          <input
            ref="photoInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="role-file-input"
            @change="selectPhoto"
          />
          <div class="photo-picker">
            <div class="photo-preview">
              <img v-if="photoPreview" :src="photoPreview" alt="人物照片预览" />
              <PictureOutlined v-else />
            </div>
            <div>
              <a-button @click="photoInput?.click()"><UploadOutlined aria-hidden="true" /> {{ photoPreview ? '更换照片' : '上传照片' }}</a-button>
              <p>支持 JPG、PNG、WebP，最大 10 MB。建议上传清晰的单人正面照。</p>
            </div>
          </div>
        </a-form-item>

        <a-form-item label="角色名称" :html-for="'asset-role-name'" required :validate-status="errors.name ? 'error' : ''" :help="errors.name">
          <a-input id="asset-role-name" v-model:value="draft.name" :maxlength="24" placeholder="输入角色名称" @change="errors.name = ''" />
        </a-form-item>
        <div class="form-columns">
          <a-form-item label="人物类型" :html-for="'asset-role-type'" required :validate-status="errors.type ? 'error' : ''" :help="errors.type">
            <a-select id="asset-role-type" v-model:value="draft.type" :options="typeOptions" placeholder="选择类型" @change="errors.type = ''" />
          </a-form-item>
          <a-form-item label="角色分类" :html-for="'asset-role-category'" required :validate-status="errors.category ? 'error' : ''" :help="errors.category">
            <a-select id="asset-role-category" v-model:value="draft.category" :options="categoryOptions" placeholder="选择分类" @change="errors.category = ''" />
          </a-form-item>
        </div>
        <a-form-item label="角色介绍" :html-for="'asset-role-description'">
          <a-textarea
            id="asset-role-description"
            v-model:value="draft.description"
            :rows="3"
            :maxlength="160"
            placeholder="填写人物风格、适用场景等"
          />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal v-model:open="categoryManagerOpen" title="管理角色分类" :width="480" :footer="null">
      <form class="role-category-form" @submit.prevent="addCategory">
        <a-input
          v-model:value="newCategoryName"
          placeholder="输入新分类名称"
          aria-label="新分类名称"
          :maxlength="categoryNameLimit"
          :status="newCategoryError ? 'error' : undefined"
          :aria-invalid="Boolean(newCategoryError)"
          :aria-describedby="newCategoryError ? 'role-category-new-error' : undefined"
          @update:value="newCategoryError = ''"
        />
        <a-button type="primary" html-type="submit">新建分类</a-button>
      </form>
      <p v-if="newCategoryError" id="role-category-new-error" class="category-error" role="alert">{{ newCategoryError }}</p>

      <ul class="role-category-list" aria-label="现有角色分类">
        <li v-for="item in assetRoleCategories" :key="item.id">
          <form v-if="editingCategoryId === item.id" class="role-category-form" @submit.prevent="renameCategory(item)">
            <a-input
              id="asset-role-category-edit"
              v-model:value="editedCategoryName"
              aria-label="编辑分类名称"
              :maxlength="categoryNameLimit"
              :status="editedCategoryError ? 'error' : undefined"
              :aria-invalid="Boolean(editedCategoryError)"
              :aria-describedby="editedCategoryError ? 'role-category-edit-error' : undefined"
              @update:value="editedCategoryError = ''"
            />
            <a-button type="link" html-type="submit">保存名称</a-button>
            <a-button type="text" @click="editingCategoryId = null">取消</a-button>
          </form>
          <div v-else class="role-category-row">
            <FolderOutlined class="category-folder" aria-hidden="true" />
            <span class="role-category-name">{{ item.label }}</span>
            <span class="role-category-count">{{ categoryUsage.get(item.id) || 0 }} 个角色</span>
            <a-button type="text" :aria-label="'重命名 ' + item.label" @click="beginRenameCategory(item)">
              <template #icon><EditOutlined aria-hidden="true" /></template>
            </a-button>
          </div>
          <p v-if="editingCategoryId === item.id && editedCategoryError" id="role-category-edit-error" class="category-error" role="alert">{{ editedCategoryError }}</p>
        </li>
      </ul>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowRightOutlined,
  DeleteOutlined,
  EditOutlined,
  FolderOpenOutlined,
  FolderOutlined,
  HeartFilled,
  HeartOutlined,
  PictureOutlined,
  PlusOutlined,
  SearchOutlined,
  TeamOutlined,
  UploadOutlined,
  UserOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import {
  assetRoleCategories,
  assetToday,
  createAssetId,
  customAssetRoles,
  favoriteAssetRoleIds,
  publicAssetRoles,
  removeAssetFile,
  storeAssetFile,
  useAssetFileUrls
} from '../data/assetStore'
import { isCreationFileInUse } from '../data/creationWorkspace'

const router = useRouter()
const route = useRoute()
const activeTab = ref('public')
const category = ref('')
const keyword = ref('')
const selectedRoleId = ref(null)
const allRoles = computed(() => [...publicAssetRoles, ...customAssetRoles.value])
const publicIds = new Set(publicAssetRoles.map((role) => role.id))
const isPublicRole = (role) => publicIds.has(role.id)
const isFavorite = (id) => favoriteAssetRoleIds.value.includes(id)
const favoriteRoles = computed(() => publicAssetRoles.filter((role) => isFavorite(role.id)))
const photoUrls = useAssetFileUrls(allRoles)
const brokenImages = ref([])
const selectedRole = computed(() => allRoles.value.find((role) => role.id === selectedRoleId.value))

watch(() => route.query.focus, (id) => {
  const role = allRoles.value.find((item) => item.id === id)
  if (!role) return
  activeTab.value = isPublicRole(role) ? 'public' : 'mine'
  selectedRoleId.value = role.id
}, { immediate: true })

const allCategoriesLabel = '全部角色'
const categoryLabels = computed(() => new Map(assetRoleCategories.value.map(({ id, label }) => [id, label])))
const categoryLabel = (id) => categoryLabels.value.get(id) ?? id
const categoryUsage = computed(() => {
  const counts = new Map()
  for (const role of allRoles.value) counts.set(role.category, (counts.get(role.category) || 0) + 1)
  return counts
})
const roleTypes = [...new Set([
  '青年女性', '青年男性', '中年女性', '中年男性', '老年女性', '老年男性', '其他',
  ...publicAssetRoles.map((role) => role.type),
  ...customAssetRoles.value.map((role) => role.type)
])]
const categoryOptions = computed(() => assetRoleCategories.value.map(({ id, label }) => ({ value: id, label })))
const typeOptions = roleTypes.map((value) => ({ value, label: value }))
const categoryFilters = computed(() => [{ id: '', label: allCategoriesLabel }, ...assetRoleCategories.value])
const tabs = computed(() => [
  { key: 'public', label: '公共角色', icon: TeamOutlined, count: publicAssetRoles.length },
  { key: 'mine', label: '我的角色', icon: UserOutlined, count: customAssetRoles.value.length },
  { key: 'favorite', label: '收藏', icon: HeartOutlined, count: favoriteRoles.value.length }
])
const tabRoles = computed(() => ({
  public: publicAssetRoles,
  mine: customAssetRoles.value,
  favorite: favoriteRoles.value
})[activeTab.value])
const hasFilters = computed(() => Boolean(category.value || keyword.value.trim()))
const filteredRoles = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  return tabRoles.value.filter((role) =>
    (!category.value || role.category === category.value) &&
    role.name.toLowerCase().includes(search)
  )
})
const emptyText = computed(() => {
  if (hasFilters.value) return '没有符合条件的角色'
  if (activeTab.value === 'favorite') return '还没有收藏公共角色'
  if (activeTab.value === 'mine') return '还没有定制角色'
  return '暂无公共角色'
})

function resetFilters() {
  category.value = ''
  keyword.value = ''
}

const categoryNameLimit = 20
const categoryManagerOpen = ref(false)
const newCategoryName = ref('')
const newCategoryError = ref('')
const editingCategoryId = ref(null)
const editedCategoryName = ref('')
const editedCategoryError = ref('')

function openCategoryManager() {
  newCategoryName.value = ''
  newCategoryError.value = ''
  editingCategoryId.value = null
  categoryManagerOpen.value = true
}

function validateCategoryName(name, existingId) {
  if (!name) return '请输入分类名称'
  if (name.length > categoryNameLimit) return `分类名称最多 ${categoryNameLimit} 个字符`
  const normalize = (text) => text.normalize('NFKC').trim().toLowerCase()
  const normalized = normalize(name)
  if (normalized === normalize(allCategoriesLabel)) return '“全部角色”是筛选入口，请使用其他名称'
  if (assetRoleCategories.value.some(({ id, label }) => id !== existingId && normalize(label) === normalized)) {
    return '已有同名分类，请换一个名称'
  }
  return ''
}

function addCategory() {
  const name = newCategoryName.value.trim()
  newCategoryError.value = validateCategoryName(name)
  if (newCategoryError.value) return
  assetRoleCategories.value.push({ id: createAssetId('role-category'), label: name })
  newCategoryName.value = ''
  message.success('分类已创建')
}

async function beginRenameCategory(item) {
  editingCategoryId.value = item.id
  editedCategoryName.value = item.label
  editedCategoryError.value = ''
  await nextTick()
  const input = document.getElementById('asset-role-category-edit')
  input?.focus()
  input?.select()
}

function renameCategory(item) {
  const name = editedCategoryName.value.trim()
  editedCategoryError.value = validateCategoryName(name, item.id)
  if (editedCategoryError.value) return
  if (name !== item.label) {
    item.label = name
    message.success('分类名称已更新')
  }
  editingCategoryId.value = null
}

function toggleFavorite(id) {
  if (isFavorite(id)) {
    favoriteAssetRoleIds.value = favoriteAssetRoleIds.value.filter((item) => item !== id)
    message.success('已取消收藏')
    return
  }
  favoriteAssetRoleIds.value = [...favoriteAssetRoleIds.value, id]
  message.success('已收藏角色')
}

function roleImage(role) {
  const url = photoUrls.value[role.blobId] || role.image
  return brokenImages.value.includes(url) ? undefined : url
}

function markBrokenImage(url) {
  if (url && !brokenImages.value.includes(url)) {
    brokenImages.value.push(url)
  }
}

function useRole(role) {
  router.push({ name: 'scene', query: { role: role.id } })
}

const editorOpen = ref(false)
const saving = ref(false)
const photoInput = ref(null)
const draft = reactive({})
const errors = reactive({ name: '', type: '', category: '', image: '' })
const selectedFile = ref(null)
const previewUrl = ref('')
const photoPreview = computed(() => previewUrl.value || roleImage(draft))
const editorTitle = computed(() => {
  if (draft.id) return '编辑角色'
  if (draft.source) return `定制同款 · ${draft.source}`
  return '定制角色'
})

function openEditor({ role, source } = {}) {
  releasePhotoPreview()
  const basis = role || source
  Object.assign(draft, {
    id: role?.id,
    name: role?.name || (source ? `${source.name}（定制）` : ''),
    type: basis?.type,
    category: basis?.category ?? (category.value || undefined),
    description: basis?.description || '',
    source: role?.source || source?.name,
    image: basis?.image,
    blobId: role?.blobId
  })
  Object.assign(errors, { name: '', type: '', category: '', image: '' })
  editorOpen.value = true
}

function editFromDetails(options) {
  selectedRoleId.value = null
  openEditor(options)
}

function releasePhotoPreview() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
  selectedFile.value = null
}

function closeEditor() {
  if (saving.value) return
  editorOpen.value = false
  releasePhotoPreview()
}

function selectPhoto(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return

  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!supportedTypes.includes(file.type)) {
    errors.image = '请选择 JPG、PNG 或 WebP 图片'
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    errors.image = '照片大小不能超过 10 MB'
    return
  }

  releasePhotoPreview()
  selectedFile.value = file
  previewUrl.value = URL.createObjectURL(file)
  errors.image = ''
}

function validateRole() {
  const name = draft.name.trim()
  const duplicate = customAssetRoles.value.some((role) => role.name === name && role.id !== draft.id)
  errors.name = name ? (duplicate ? '已有同名角色，请换一个名称' : '') : '请输入角色名称'
  errors.type = draft.type ? '' : '请选择人物类型'
  errors.category = categoryLabels.value.has(draft.category) ? '' : '请选择角色分类'
  errors.image = selectedFile.value || draft.image || draft.blobId ? '' : '请上传人物照片'
  return !Object.values(errors).some(Boolean)
}

async function saveRole() {
  if (saving.value || !validateRole()) return
  const oldBlobId = draft.blobId
  const id = draft.id || createAssetId('role')
  const file = selectedFile.value
  const blobId = file ? createAssetId('role-photo') : oldBlobId
  const role = {
    ...draft,
    id,
    image: file ? undefined : draft.image,
    blobId,
    name: draft.name.trim(),
    description: draft.description.trim(),
    updatedAt: assetToday()
  }

  saving.value = true
  try {
    if (file) await storeAssetFile(blobId, file)

    const isEdit = Boolean(draft.id)
    customAssetRoles.value = isEdit
      ? customAssetRoles.value.map((item) => item.id === id ? role : item)
      : [role, ...customAssetRoles.value]
    editorOpen.value = false
    releasePhotoPreview()
    activeTab.value = 'mine'
    resetFilters()
    message.success(isEdit ? '角色已更新' : '角色已创建')
    if (oldBlobId && blobId !== oldBlobId && !isCreationFileInUse(oldBlobId)) {
      removeAssetFile(oldBlobId).catch(() => undefined)
    }
  } catch {
    message.error('无法保存照片，请重试')
  } finally {
    saving.value = false
  }
}

async function deleteRole(role) {
  if (!role) return
  try {
    if (role.blobId && !isCreationFileInUse(role.blobId)) await removeAssetFile(role.blobId)
    customAssetRoles.value = customAssetRoles.value.filter((item) => item.id !== role.id)
    selectedRoleId.value = null
    message.success('角色已删除')
  } catch {
    message.error('暂时无法删除，请重试')
  }
}

watch([() => route.query.action, () => route.query.tab], ([action, tab]) => {
  if (action === 'customize') {
    activeTab.value = 'mine'
    selectedRoleId.value = null
    openEditor()
    router.replace({ query: { ...route.query, action: undefined } })
  } else if (tabs.value.some(({ key }) => key === tab)) {
    activeTab.value = tab
    resetFilters()
  }
}, { immediate: true })

onBeforeUnmount(releasePhotoPreview)
</script>

<style scoped>
.roles-page :deep(.page-header) {
  margin-bottom: 12px;
}

.role-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 18px;
}

.role-tabs :deep(.ant-tabs-nav)::before {
  border-color: #e9e8f1;
}

.role-tabs :deep(.ant-tabs-tab) {
  padding: 12px 4px;
  font-weight: 500;
}

.role-tabs :deep(.ant-tabs-tab-active .ant-tabs-tab-btn),
.role-tabs :deep(.ant-tabs-tab:hover),
.role-tabs :deep(.ant-tabs-tab-active .tab-count) {
  color: var(--primary-deep);
}

.role-tabs :deep(.ant-tabs-tab .anticon) {
  margin-right: 6px;
}

.role-tabs :deep(.ant-tabs-ink-bar) {
  background: var(--primary);
}

.tab-count {
  display: inline-flex;
  min-width: 20px;
  height: 18px;
  align-items: center;
  justify-content: center;
  margin-left: 3px;
  padding: 0 5px;
  border-radius: 10px;
  background: #eeebf6;
  color: #6e6984;
  font-size: 11px;
  line-height: 1;
  font-weight: 600;
}

.role-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 17px;
}

.role-categories {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  min-width: 0;
  gap: 8px;
}

.role-category-filter {
  min-height: 32px;
  max-width: 100%;
  overflow-wrap: anywhere;
  padding: 0 13px;
  border: 1px solid #eae8f2;
  border-radius: 7px;
  background: #fff;
  color: #555369;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
}

.role-category-filter:hover {
  color: var(--primary-deep);
  border-color: #cfc3f8;
}

.role-categories .category-active {
  background: #f0ebff;
  border-color: #e4dafd;
  color: var(--primary-deep);
  font-weight: 600;
}

.role-category-manager {
  color: #625a76;
  flex: none;
}

.role-search {
  width: min(100%, 220px);
}

.role-search :deep(.ant-input-prefix) {
  margin-right: 7px;
  color: #69667e;
}

.role-gallery {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 17px;
}

.role-card {
  overflow: hidden;
  min-width: 0;
  background: #fff;
  border: 1px solid #eae8f2;
  border-radius: 12px;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.role-card:hover {
  border-color: #d9cff5;
  box-shadow: 0 4px 16px rgb(43 24 88 / 7%);
}

.role-cover {
  display: grid;
  position: relative;
  height: clamp(150px, 15vw, 220px);
  overflow: hidden;
  place-items: center;
  background: #e9e4f4;
}

.role-cover[data-category="产品讲解"] {
  background: #e2ece9;
}

.role-cover[data-category="剧情演绎"] {
  background: #f2e6dc;
}

.role-cover-button {
  display: grid;
  position: absolute;
  inset: 0;
  width: 100%;
  padding: 0;
  border: 0;
  place-items: center;
  background: transparent;
  cursor: pointer;
}

.role-cover-button:focus-visible {
  outline: 3px solid var(--primary);
  outline-offset: -3px;
}

.role-cover img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  object-position: center 18%;
}

.role-cover-placeholder {
  color: #706389;
  font-size: 46px;
}

.role-tag,
.role-favorite {
  position: absolute;
  z-index: 1;
  background: rgb(255 255 255 / 94%);
  box-shadow: 0 1px 4px rgb(18 12 38 / 12%);
}

.role-tag {
  top: 12px;
  left: 12px;
  max-width: calc(100% - 64px);
  overflow: hidden;
  padding: 3px 8px;
  border-radius: 5px;
  color: #494258;
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

.role-favorite {
  display: inline-grid;
  top: 11px;
  right: 11px;
  width: 32px;
  height: 32px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 8px;
  color: #5c5471;
  font-size: 15px;
  cursor: pointer;
}

.role-favorite.favorited,
.role-favorite:hover {
  color: #b33476;
}

.role-card-body {
  padding: 12px 14px 13px;
}

.role-card-heading {
  display: flex;
  min-width: 0;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.role-card-heading h2,
.detail-name {
  margin: 0;
  color: var(--text-main);
  font-size: 16px;
  font-weight: 650;
  overflow-wrap: anywhere;
}

.role-card-heading span {
  flex-shrink: 0;
  color: #6f6a83;
  font-size: 12px;
}

.role-card-body p {
  overflow: hidden;
  margin: 6px 0 9px;
  color: #666278;
  font-size: 12px;
  line-height: 1.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-card-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
  padding-top: 10px;
  border-top: 1px solid #f0eef5;
}

.role-card-actions :deep(.ant-btn) {
  height: 26px;
  font-size: 12px;
}

.role-card-actions :deep(.ant-btn-link) {
  padding-inline: 2px;
  color: var(--primary-deep);
}

.role-card-actions :deep(.ant-btn-link .anticon) {
  margin-left: 2px;
}

.role-empty {
  display: grid;
  min-height: 280px;
  place-items: center;
}

.detail-photo {
  height: 228px;
  border-radius: 10px;
}

.detail-name {
  margin-top: 18px;
  font-size: 20px;
}

.detail-list {
  display: grid;
  gap: 10px;
  margin: 16px 0;
}

.detail-list div {
  display: flex;
  align-items: baseline;
  gap: 16px;
}

.detail-list dt {
  width: 68px;
  flex: none;
  color: #666278;
}

.detail-list dd {
  margin: 0;
  color: var(--text-main);
  overflow-wrap: anywhere;
}

.detail-description {
  border-top: 1px solid #efedf3;
  padding-top: 16px;
}

.detail-description h3 {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
}

.detail-description p {
  margin: 0;
  color: #666278;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
}

.role-form {
  margin-top: 16px;
}

.role-form :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.role-file-input {
  display: none;
}

.photo-picker {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px;
  border: 1px solid #efedf5;
  border-radius: 8px;
  background: #faf9fe;
}

.photo-picker p {
  margin: 8px 0 0;
  color: #6f6a83;
  font-size: 12px;
}

.photo-preview {
  display: grid;
  flex: 0 0 84px;
  height: 72px;
  overflow: hidden;
  place-items: center;
  border-radius: 6px;
  background: #eeebf6;
  color: #756993;
  font-size: 20px;
}

.photo-preview img {
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  object-position: center 35%;
}

.form-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.role-category-form,
.role-category-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.role-category-form :deep(.ant-input) { min-width: 0; }
.role-category-form :deep(.ant-btn),
.role-category-row :deep(.ant-btn) { flex: none; border-radius: 7px; }

.role-category-list {
  max-height: 288px;
  overflow-y: auto;
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
}

.role-category-list li {
  padding: 8px 0;
  border-top: 1px solid #eeedf4;
}

.category-folder { flex: none; color: var(--primary); }
.role-category-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.role-category-count { flex: none; color: #6f6a83; font-size: 12px; }
.category-error { margin: 4px 0 0; color: #b63755; font-size: 12px; }

@media (max-width: 1080px) {
  .role-gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 750px) {
  .role-categories { flex-basis: 100%; }

  .role-gallery {
    grid-template-columns: 1fr;
  }

  .roles-page :deep(.page-header) {
    flex-wrap: wrap;
  }
}
</style>
