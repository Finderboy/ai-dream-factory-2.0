<template>
  <div class="asset-page material-page">
    <PageHeader title="我的素材库" desc="管理图片、视频、道具和场景，随时用于视频创作。">
      <template #actions>
        <a-button type="primary" size="large" @click="openUpload">
          <template #icon><UploadOutlined aria-hidden="true" /></template>
          上传素材
        </a-button>
      </template>
    </PageHeader>

    <section class="asset-panel material-library" aria-label="素材列表">
      <div class="library-header">
        <div class="library-tabs" role="group" aria-label="素材类型">
          <button
            v-for="tab in tabs" :key="tab.value" type="button" class="library-tab"
            :class="{ active: activeType === tab.value }" :aria-pressed="activeType === tab.value"
            @click="switchType(tab.value)"
          >
            <component :is="tab.icon" aria-hidden="true" />{{ tab.label }}<span>{{ typeCounts[tab.value] }}</span>
          </button>
        </div>
        <a-input
          v-model:value="keyword" class="library-search" placeholder="搜索素材名称" aria-label="搜索素材名称"
          allow-clear
        >
          <template #prefix><SearchOutlined /></template>
        </a-input>
      </div>

      <div v-if="activeType === 'image'" class="category-bar">
        <div class="category-pills" role="group" aria-label="素材分类">
          <button
            v-for="category in filters" :key="category.value" type="button" class="category-pill"
            :class="{ active: activeCategory === category.value }" :aria-pressed="activeCategory === category.value"
            @click="activeCategory = category.value"
          >
            <LockOutlined v-if="fixedImageCategories.includes(category.value)" title="系统分类" />
            {{ category.label }}
          </button>
        </div>
        <a-button type="text" class="category-manager" @click="openCategoryManager">
          <template #icon><FolderOpenOutlined aria-hidden="true" /></template>
          管理分类
        </a-button>
      </div>

      <div class="library-body">
        <div class="library-results">
          <div v-if="selectedIds.length" class="batch-actions">
            <a-checkbox :checked="allSelected" :indeterminate="!allSelected" aria-label="全选当前素材" @change="toggleAll" />
            <span>已选 {{ selectedIds.length }} 项</span>
            <a-button v-if="activeType === 'image'" size="small" @click="openEdit(selectedItems)">移动分类</a-button>
            <a-button size="small" danger @click="confirmDelete(selectedItems)">删除</a-button>
            <a-button size="small" type="link" @click="selectedIds = []">取消选择</a-button>
          </div>
          <span v-else class="result-count" aria-live="polite">共 {{ visibleItems.length }} 项素材</span>
          <div class="library-tools">
            <VideoViewToggle v-if="activeType === 'video'" v-model="viewMode" />
            <a-select v-model:value="sortOrder" class="sort-picker" aria-label="素材排序" :options="sortOptions" />
          </div>
        </div>

        <div v-if="visibleItems.length" class="material-grid" :class="{ 'material-list': activeType === 'video' && viewMode === 'list' }">
          <article v-for="item in visibleItems" :key="item.id" class="material-card" :class="{ selected: isSelected(item.id) }">
            <div class="material-visual" :class="item.type">
              <button type="button" class="cover-button" :aria-label="`预览 ${item.name}`" @click="previewId = item.id">
                <img v-if="coverFor(item)" :src="coverFor(item)" alt="" loading="lazy" />
                <video v-else-if="item.type === 'video' && urlFor(item)" :src="`${urlFor(item)}#t=0.1`" muted playsinline preload="metadata" aria-hidden="true" />
                <component :is="item.type === 'video' ? VideoCameraOutlined : PictureOutlined" v-else class="cover-placeholder" />
                <span v-if="item.type === 'video'" class="play-icon"><PlayCircleFilled /></span>
                <span v-if="item.duration" class="duration-label">{{ item.duration }}</span>
              </button>
              <a-checkbox
                class="cover-select" :checked="isSelected(item.id)" :aria-label="`选择 ${item.name}`"
                @change="toggleSelection(item.id)"
              />
            </div>
            <div class="material-info">
              <div class="material-title-line">
                <button type="button" class="material-title" :title="item.name" @click="previewId = item.id">{{ item.name }}</button>
                <a-dropdown :trigger="['click']">
                  <a-button type="text" size="small" class="material-more" :aria-label="`管理 ${item.name}`">
                    <template #icon><EllipsisOutlined /></template>
                  </a-button>
                  <template #overlay>
                    <a-menu>
                      <a-menu-item key="preview" @click="previewId = item.id">预览</a-menu-item>
                      <a-menu-item key="edit" @click="openEdit([item])">编辑信息</a-menu-item>
                      <a-menu-item v-if="item.type === 'image'" key="use" @click="useInScene(item)">用于视频场景</a-menu-item>
                      <a-menu-divider />
                      <a-menu-item key="delete" danger @click="confirmDelete([item])">删除</a-menu-item>
                    </a-menu>
                  </template>
                </a-dropdown>
              </div>
              <div class="material-meta">
                <span class="category-label">{{ materialCategory(item) }}</span>
                <span class="format-label">{{ item.format }}<template v-if="item.size"> · {{ readableSize(item.size) }}</template></span>
              </div>
            </div>
          </article>
        </div>
        <div v-else class="asset-empty material-empty">
          <div class="empty-icon"><PictureOutlined /></div>
          <h2>{{ emptyText }}</h2>
          <a-button v-if="keyword.trim()" @click="keyword = ''">清除搜索</a-button>
          <a-button v-else @click="openUpload">
            <template #icon><UploadOutlined aria-hidden="true" /></template>
            上传素材
          </a-button>
        </div>
      </div>
    </section>

    <a-modal
      :open="uploadOpen" :title="activeType === 'image' ? '上传图片' : '上传视频'" :width="544"
      ok-text="上传" cancel-text="取消" :confirm-loading="uploading" :mask-closable="!uploading"
      :keyboard="!uploading" :closable="!uploading" :ok-button-props="{ disabled: !uploadFiles.length }"
      :cancel-button-props="{ disabled: uploading }" @ok="submitUpload" @cancel="uploadOpen = false"
    >
      <label v-if="activeType === 'image'" class="material-field">
        <span>存入分类</span>
        <a-select v-model:value="uploadCategory" :options="imageCategoryOptions" :disabled="uploading" />
      </label>
      <input ref="filePicker" class="file-picker" type="file" :accept="`${activeType}/*`" multiple tabindex="-1" @change="onFileChange" />
      <button
        type="button" class="upload-drop-zone" :class="{ dragging }" :disabled="uploading"
        @click="filePicker?.click()" @dragover.prevent="dragging = !uploading" @dragleave.prevent="dragging = false" @drop.prevent="onDrop"
      >
        <span class="upload-drop-icon"><InboxOutlined aria-hidden="true" /></span>
        <strong>点击选择或拖拽文件到此处</strong>
        <span>{{ activeType === 'image' ? '支持批量上传图片' : '支持批量上传视频' }}</span>
      </button>
      <ul v-if="uploadFiles.length" class="upload-list" aria-label="待上传文件">
        <li v-for="file in uploadFiles" :key="file.id" class="upload-file">
          <FileOutlined />
          <span class="upload-filename" :title="file.file.name">{{ file.file.name }}</span>
          <span class="muted">{{ readableSize(file.file.size) }}</span>
          <a-button size="small" type="text" :disabled="uploading" :aria-label="`移除 ${file.file.name}`" @click="removeQueuedFile(file.id)">
            <template #icon><CloseOutlined /></template>
          </a-button>
        </li>
      </ul>
    </a-modal>

    <a-modal :open="Boolean(previewItem)" title="素材预览" :width="900" :footer="null" @cancel="closePreview">
      <div v-if="previewItem" class="preview-layout">
        <div class="preview-media">
          <img v-if="previewItem.type === 'image' && urlFor(previewItem)" :src="urlFor(previewItem)" :alt="previewItem.name" />
          <video
            v-else-if="previewItem.type === 'video' && urlFor(previewItem)" :key="previewItem.id" :src="urlFor(previewItem)"
            :poster="previewItem.thumbnail" controls playsinline preload="metadata"
          />
          <span v-else class="preview-status"><LoadingOutlined /> 正在加载素材</span>
        </div>
        <div class="preview-info">
          <h2>{{ previewItem.name }}</h2>
          <dl>
            <div><dt>分类</dt><dd>{{ materialCategory(previewItem) }}</dd></div>
            <div><dt>类型</dt><dd>{{ previewItem.type === 'image' ? '图片' : '视频' }}</dd></div>
            <div><dt>格式</dt><dd>{{ previewItem.format || '—' }}</dd></div>
            <div v-if="previewItem.size"><dt>大小</dt><dd>{{ readableSize(previewItem.size) }}</dd></div>
            <div v-if="previewItem.duration"><dt>时长</dt><dd>{{ previewItem.duration }}</dd></div>
            <div><dt>更新时间</dt><dd>{{ previewItem.updatedAt }}</dd></div>
          </dl>
          <div class="preview-actions">
            <a-button v-if="previewItem.type === 'image'" type="primary" @click="useInScene(previewItem)">用于视频场景</a-button>
            <a-button @click="openEdit([previewItem])">编辑信息</a-button>
          </div>
        </div>
      </div>
    </a-modal>

    <a-modal v-model:open="editOpen" :title="editNameAllowed ? '编辑素材' : '移动分类'" :width="440" ok-text="保存" cancel-text="取消" @ok="saveEdit">
      <label v-if="editNameAllowed" class="material-field">
        <span>素材名称</span>
        <a-input v-model:value="editName" placeholder="输入素材名称" :maxlength="100" @press-enter="saveEdit" />
      </label>
      <label v-if="activeType === 'image'" class="material-field">
        <span>存入分类</span>
        <a-select v-model:value="editCategory" :options="imageCategoryOptions" placeholder="请选择分类" />
      </label>
    </a-modal>

    <a-modal v-model:open="categoryOpen" title="管理图片分类" :width="480" :footer="null">
      <form class="category-form" @submit.prevent="createCategory">
        <a-input v-model:value="newCategoryName" aria-label="新分类名称" placeholder="输入新分类名称" :maxlength="20" />
        <a-button type="primary" html-type="submit">新建分类</a-button>
      </form>
      <ul class="managed-category-list" aria-label="现有分类">
        <li v-for="category in categories" :key="category">
          <template v-if="category === editingCategory">
            <a-input v-model:value="editedCategoryName" aria-label="编辑分类名称" :maxlength="20" @press-enter="renameCategory" />
            <a-button size="small" type="link" @click="renameCategory">保存</a-button>
            <a-button size="small" type="text" @click="editingCategory = null">取消</a-button>
          </template>
          <template v-else>
            <div class="managed-category-name"><FolderOutlined /><span>{{ category }}</span></div>
            <span class="muted">{{ categoryCount(category) }} 项</span>
            <span v-if="fixedImageCategories.includes(category)" class="fixed-category"><LockOutlined /> 系统分类</span>
            <template v-else-if="isEditableCategory(category)">
              <a-button type="text" size="small" :aria-label="`重命名 ${category}`" @click="beginCategoryEdit(category)">
                <template #icon><EditOutlined /></template>
              </a-button>
              <a-button type="text" size="small" danger :aria-label="`删除分类 ${category}`" @click="confirmDeleteCategory(category)">
                <template #icon><DeleteOutlined /></template>
              </a-button>
            </template>
          </template>
        </li>
      </ul>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  CloseOutlined, DeleteOutlined, EditOutlined, EllipsisOutlined, FileOutlined, FolderOpenOutlined, FolderOutlined,
  InboxOutlined, LoadingOutlined, LockOutlined, PictureOutlined, PlayCircleFilled, SearchOutlined, UploadOutlined, VideoCameraOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import VideoViewToggle from '../components/VideoViewToggle.vue'
import {
  assetMaterials, assetMaterialCategories, createAssetId, assetToday, fixedImageCategories, storeAssetFile, removeAssetFile, useAssetFileUrls
} from '../data/assetStore.js'
import { isCreationFileInUse } from '../data/creationWorkspace'

const router = useRouter()
const route = useRoute()
const uncategorized = '未分类'
const tabs = [
  { value: 'image', label: '图片库', icon: PictureOutlined },
  { value: 'video', label: '视频库', icon: VideoCameraOutlined }
]
const sortOptions = [
  { value: 'recent', label: '最近更新' },
  { value: 'name', label: '按名称排序' }
]
const extensions = {
  image: /\.(png|jpe?g|webp|gif|avif|bmp|svg|heic|heif)$/i,
  video: /\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)$/i
}

const activeType = ref('image')
const activeCategory = ref('')
const keyword = ref('')
const sortOrder = ref('recent')
const viewMode = ref('cards')
const selectedIds = ref([])
const fileUrls = useAssetFileUrls(assetMaterials)

const typeCounts = computed(() => ({
  image: assetMaterials.value.filter((item) => item.type === 'image').length,
  video: assetMaterials.value.filter((item) => item.type === 'video').length
}))
const currentItems = computed(() => assetMaterials.value.filter((item) => item.type === activeType.value))
const categories = computed(() => assetMaterialCategories.value.image)
const imageCategoryOptions = computed(() => categories.value.map((value) => ({ value, label: value })))
const filters = computed(() => [
  { value: '', label: '全部' },
  ...imageCategoryOptions.value
])
const visibleItems = computed(() => {
  const search = keyword.value.trim().toLowerCase()
  return currentItems.value.filter((item) =>
    (!activeCategory.value || item.category === activeCategory.value) && item.name.toLowerCase().includes(search)
  ).sort((first, second) => sortOrder.value === 'name'
    ? first.name.localeCompare(second.name, 'zh-CN')
    : second.updatedAt.localeCompare(first.updatedAt))
})
const selectedItems = computed(() => visibleItems.value.filter((item) => selectedIds.value.includes(item.id)))
const allSelected = computed(() => visibleItems.value.length > 0 && selectedItems.value.length === visibleItems.value.length)
const emptyText = computed(() => {
  if (keyword.value.trim()) return '未找到匹配的素材'
  return activeType.value === 'video' ? '暂无视频素材' : '此分类暂无素材'
})

watch([activeType, activeCategory, keyword], () => { selectedIds.value = [] })

function switchType(type) {
  if (type === activeType.value) return
  activeType.value = type
  activeCategory.value = ''
  keyword.value = ''
}

function categoryCount(category) {
  return currentItems.value.filter((item) => item.category === category).length
}

function materialCategory(item) {
  return item.type === 'video' ? uncategorized : item.category
}

function isEditableCategory(category) {
  return categories.value.includes(category) && category !== uncategorized && !fixedImageCategories.includes(category)
}

function isSelected(id) {
  return selectedIds.value.includes(id)
}

function toggleSelection(id) {
  selectedIds.value = isSelected(id) ? selectedIds.value.filter((selectedId) => selectedId !== id) : [...selectedIds.value, id]
}

function toggleAll(event) {
  selectedIds.value = event.target.checked ? visibleItems.value.map((item) => item.id) : []
}

function urlFor(item) {
  return item.blobId ? fileUrls.value[item.blobId] : item.src
}

function coverFor(item) {
  return item.type === 'image' ? urlFor(item) : item.thumbnail
}

function readableSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const uploadOpen = ref(false)
const uploading = ref(false)
const uploadCategory = ref(uncategorized)
const uploadFiles = ref([])
const filePicker = ref(null)
const dragging = ref(false)

function openUpload() {
  uploadCategory.value = activeCategory.value || uncategorized
  uploadFiles.value = []
  dragging.value = false
  uploadOpen.value = true
}

function onFileChange(event) {
  stageFiles(event.target.files)
  event.target.value = ''
}

function onDrop(event) {
  dragging.value = false
  if (!uploading.value) stageFiles(event.dataTransfer.files)
}

function stageFiles(files) {
  let skipped = 0
  for (const file of files) {
    const supported = file.type && file.type !== 'application/octet-stream'
      ? file.type.startsWith(`${activeType.value}/`)
      : extensions[activeType.value].test(file.name)
    if (!supported || !file.size) {
      skipped += 1
      continue
    }
    const duplicate = uploadFiles.value.some((entry) => entry.file.name === file.name &&
      entry.file.lastModified === file.lastModified && entry.file.size === file.size)
    if (!duplicate) uploadFiles.value.push({ id: createAssetId('material'), file })
  }
  if (skipped) message.warning(`${skipped} 个文件为空或与当前素材类型不符`)
}

function removeQueuedFile(id) {
  uploadFiles.value = uploadFiles.value.filter((entry) => entry.id !== id)
}

async function submitUpload() {
  if (uploading.value || !uploadFiles.value.length) return
  uploading.value = true
  const queued = [...uploadFiles.value]
  const type = activeType.value
  const category = uploadCategory.value
  const results = await Promise.allSettled(queued.map(async ({ id, file }) => {
    await storeAssetFile(id, file)
    const extension = file.name.match(/\.([^.]+)$/)?.[1]
    return {
      id,
      name: (extension ? file.name.slice(0, -(extension.length + 1)) : file.name).trim() || file.name,
      type,
      category,
      blobId: id,
      format: (extension || file.type.split('/')[1] || '').toUpperCase(),
      size: file.size,
      updatedAt: assetToday()
    }
  }))
  const imported = results.filter((result) => result.status === 'fulfilled').map((result) => result.value)
  const failed = queued.filter((entry, index) => results[index].status === 'rejected')
  if (imported.length) {
    assetMaterials.value = [...imported, ...assetMaterials.value]
    activeCategory.value = type === 'image' ? category : ''
    keyword.value = ''
    sortOrder.value = 'recent'
    selectedIds.value = []
    message.success(`已上传 ${imported.length} 项素材`)
  }
  uploadFiles.value = failed
  uploading.value = false
  if (failed.length) message.error(`${failed.length} 个文件未能保存，可重试上传`)
  else uploadOpen.value = false
}

const previewId = ref(null)
const previewItem = computed(() => assetMaterials.value.find((item) => item.id === previewId.value))

watch(() => route.query.focus, (id) => {
  const item = assetMaterials.value.find((material) => material.id === id)
  if (!item) return
  switchType(item.type)
  previewId.value = item.id
}, { immediate: true })

function closePreview() {
  previewId.value = null
  if (!route.query.focus) return
  const query = { ...route.query }
  delete query.focus
  router.replace({ query })
}

function useInScene(item) {
  router.push({ name: 'scene', query: { material: item.id } })
}

const editOpen = ref(false)
const editIds = ref([])
const editName = ref('')
const editCategory = ref(undefined)
const editNameAllowed = computed(() => editIds.value.length === 1)

function openEdit(items) {
  if (!items.length) return
  if (previewId.value) closePreview()
  editIds.value = items.map((item) => item.id)
  editName.value = items[0].name
  editCategory.value = items.every((item) => item.category === items[0].category) ? items[0].category : undefined
  editOpen.value = true
}

function saveEdit() {
  const name = editName.value.trim()
  if (editNameAllowed.value && !name) return message.warning('请输入素材名称')
  if (activeType.value === 'image' && !editCategory.value) return message.warning('请选择分类')
  assetMaterials.value = assetMaterials.value.map((item) => editIds.value.includes(item.id) ? {
    ...item,
    name: editNameAllowed.value ? name : item.name,
    category: item.type === 'image' ? editCategory.value : item.category,
    updatedAt: assetToday()
  } : item)
  selectedIds.value = []
  editOpen.value = false
  message.success('已保存素材信息')
}

function confirmDelete(items) {
  if (!items.length) return
  Modal.confirm({
    title: items.length === 1 ? `删除「${items[0].name}」？` : `删除选中的 ${items.length} 项素材？`,
    content: '删除后，素材将从素材库移除。',
    okText: '删除',
    cancelText: '取消',
    okType: 'danger',
    async onOk() {
      const results = await Promise.allSettled(items.map(({ blobId }) =>
        blobId && !isCreationFileInUse(blobId) ? removeAssetFile(blobId) : undefined))
      const deleted = new Set(items.filter((item, index) => results[index].status === 'fulfilled').map((item) => item.id))
      assetMaterials.value = assetMaterials.value.filter((item) => !deleted.has(item.id))
      selectedIds.value = selectedIds.value.filter((id) => !deleted.has(id))
      if (deleted.has(previewId.value)) closePreview()
      if (deleted.size) message.success(`已删除 ${deleted.size} 项素材`)
      if (deleted.size !== items.length) message.error('部分素材未能删除，请重试')
    }
  })
}

const categoryOpen = ref(false)
const newCategoryName = ref('')
const editingCategory = ref(null)
const editedCategoryName = ref('')

function openCategoryManager() {
  newCategoryName.value = ''
  editingCategory.value = null
  categoryOpen.value = true
}

function validNewCategory(name) {
  if (!name) {
    message.warning('请输入分类名称')
    return false
  }
  if (categories.value.includes(name)) {
    message.warning('分类已存在')
    return false
  }
  return true
}

function createCategory() {
  const name = newCategoryName.value.trim()
  if (!validNewCategory(name)) return
  assetMaterialCategories.value.image = [...categories.value, name]
  newCategoryName.value = ''
  message.success('已创建分类')
}

function beginCategoryEdit(category) {
  if (!isEditableCategory(category)) return
  editingCategory.value = category
  editedCategoryName.value = category
}

function renameCategory() {
  const newName = editedCategoryName.value.trim()
  const oldName = editingCategory.value
  if (!isEditableCategory(oldName)) return
  if (oldName === newName) {
    editingCategory.value = null
    return
  }
  if (!validNewCategory(newName)) return
  assetMaterialCategories.value.image = categories.value.map((category) => category === oldName ? newName : category)
  moveCategoryItems(oldName, newName)
  if (activeCategory.value === oldName) activeCategory.value = newName
  editingCategory.value = null
  message.success('已重命名分类')
}

function moveCategoryItems(oldCategory, newCategory) {
  assetMaterials.value = assetMaterials.value.map((item) => item.type === 'image' && item.category === oldCategory
    ? { ...item, category: newCategory }
    : item)
}

function confirmDeleteCategory(category) {
  if (!isEditableCategory(category)) return
  Modal.confirm({
    title: `删除「${category}」分类？`,
    content: '此分类的素材将移动至「未分类」。',
    okText: '删除分类',
    cancelText: '取消',
    okType: 'danger',
    onOk() {
      assetMaterialCategories.value.image = categories.value.filter((name) => name !== category)
      moveCategoryItems(category, uncategorized)
      if (activeCategory.value === category) activeCategory.value = ''
      message.success('已删除分类')
    }
  })
}
</script>

<style scoped>
.material-library { overflow: hidden; border-radius: 14px; }
.library-header, .category-bar, .library-results {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.library-header {
  padding: 0 22px;
  border-bottom: 1px solid var(--border);
  min-height: 61px;
}
.library-tabs { display: flex; gap: 24px; min-width: max-content; align-self: stretch; }
.library-tab {
  padding: 1px 0 0;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 0;
  color: #63687b;
  background: none;
  font-weight: 600;
  cursor: pointer;
}
.library-tab > span:last-child {
  padding: 1px 7px;
  border-radius: 9px;
  background: #f0f1f6;
  color: #656b80;
  font-size: 11px;
  font-weight: 500;
}
.library-tab.active { color: var(--primary-deep); }
.library-tab.active > span:last-child { color: var(--primary-deep); background: #f1ecff; }
.library-tab.active::after {
  content: '';
  position: absolute;
  inset: auto 0 -1px;
  height: 2px;
  border-radius: 3px 3px 0 0;
  background: var(--primary);
}
.library-search { width: min(250px, 38%); }
.library-search :deep(.ant-input-prefix) { color: #7b8195; }
.category-bar { padding: 14px 22px; border-bottom: 1px solid var(--border); }
.category-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.category-pill {
  padding: 5px 12px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: #62677b;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
}
.category-pill:hover { background: #f7f4ff; color: var(--primary-deep); }
.category-pill.active { background: #f1ecff; color: var(--primary-deep); font-weight: 600; }
.category-pill .anticon { margin-right: 3px; color: #756292; font-size: 11px; }
.category-manager { flex: 0 0 auto; color: #63687b; }
.library-body { padding: 16px 22px 24px; }
.library-results { min-height: 32px; margin-bottom: 16px; }
.result-count, .muted { color: #72798e; font-size: 12px; white-space: nowrap; }
.library-tools { display: flex; align-items: center; gap: 8px; }
.sort-picker { width: 120px; }
.batch-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
.material-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.material-card {
  min-width: 0;
  border: 1px solid #e8eaf2;
  border-radius: 11px;
  overflow: hidden;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}
.material-card:hover { border-color: #dcd3ff; box-shadow: 0 4px 14px #3020510e; }
.material-card.selected { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
.material-visual { position: relative; background: #f1eef7; }
.material-visual.video { background: #e5e1ec; }
.cover-button {
  width: 100%;
  aspect-ratio: 16 / 10;
  appearance: none;
  border: 0;
  background: transparent;
  display: grid;
  place-items: center;
  position: relative;
  cursor: pointer;
  padding: 0;
}
.cover-button img, .cover-button video { width: 100%; height: 100%; position: absolute; inset: 0; object-fit: cover; }
.cover-placeholder { color: #9a89c1; font-size: 24px; }
.play-icon { position: absolute; z-index: 1; color: #fff; font-size: 32px; text-shadow: 0 2px 8px #0006; }
.duration-label {
  position: absolute;
  right: 8px;
  bottom: 8px;
  border-radius: 5px;
  padding: 2px 6px;
  color: white;
  background: #171228ba;
  font-size: 11px;
}
.cover-select {
  position: absolute;
  top: 9px;
  left: 9px;
  padding: 2px 4px;
  margin: 0;
  border-radius: 5px;
  background: #ffffffe8;
}
.material-info { padding: 9px 12px 12px; }
.material-title-line { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.material-title {
  overflow: hidden;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-main);
  font-weight: 650;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.material-title:hover { color: var(--primary-deep); }
.material-more { color: #72798e; font-size: 17px; flex: 0 0 auto; }
.material-meta { display: flex; align-items: baseline; gap: 8px; margin-top: 5px; font-size: 11px; }
.category-label {
  flex: 0 1 auto;
  padding: 2px 7px;
  border-radius: 4px;
  color: #6547ca;
  background: #f3efff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.format-label { flex: 1 0 auto; text-align: right; white-space: nowrap; color: #72798e; }
.material-grid.material-list { grid-template-columns: minmax(0, 1fr); gap: 8px; }
.material-list .material-card { display: grid; grid-template-columns: 146px minmax(0, 1fr); align-items: center; }
.material-list .cover-button { aspect-ratio: 16 / 9; }
.material-list .play-icon { font-size: 22px; }
.material-list .material-info { padding: 12px 16px; }
.material-empty { display: grid; justify-items: center; align-content: center; gap: 14px; min-height: 285px; }
.empty-icon { color: var(--primary); background: #f2ecff; border-radius: 15px; padding: 12px; font-size: 23px; line-height: 1; }
.material-empty h2 { margin: 0; color: #505469; font-size: 15px; font-weight: 600; }
.material-field { display: grid; gap: 7px; margin: 14px 0; }
.material-field > span { font-weight: 600; color: #35354a; }
.file-picker { display: none; }
.upload-drop-zone {
  display: grid;
  gap: 6px;
  justify-items: center;
  width: 100%;
  padding: 24px 12px;
  border: 1px dashed #cfc0fd;
  border-radius: 10px;
  color: #5a4e77;
  background: #faf8ff;
  cursor: pointer;
}
.upload-drop-zone:hover, .upload-drop-zone.dragging { background: #f3edff; border-color: var(--primary); }
.upload-drop-zone:disabled { cursor: wait; }
.upload-drop-zone > span:last-child { color: #72798e; font-size: 12px; }
.upload-drop-icon { color: var(--primary-deep); font-size: 26px; }
.upload-list, .managed-category-list { list-style: none; padding: 0; margin: 12px 0 0; max-height: 210px; overflow: auto; }
.upload-file, .managed-category-list li { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--border); padding: 7px 2px; }
.upload-filename { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.preview-layout { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 20px; margin-top: 16px; }
.preview-media { min-height: 230px; display: grid; place-items: center; background: #f1edf7; border-radius: 10px; overflow: hidden; }
.preview-media img, .preview-media video { width: 100%; max-height: 500px; object-fit: contain; }
.preview-status { color: #72798e; }
.preview-info h2 { margin: 0 0 12px; font-size: 18px; overflow-wrap: anywhere; }
.preview-info dl { margin: 0 0 18px; }
.preview-info dl > div { display: grid; grid-template-columns: 65px 1fr; gap: 5px; padding: 7px 0; border-bottom: 1px solid var(--border); }
.preview-info dt { color: #72798e; }
.preview-info dd { margin: 0; overflow-wrap: anywhere; }
.preview-actions, .category-form { display: flex; gap: 8px; }
.preview-actions { flex-wrap: wrap; }
.category-form { margin-top: 16px; }
.managed-category-name { flex: 1; display: flex; align-items: center; gap: 8px; }
.managed-category-name :deep(.anticon) { color: var(--primary); }
.managed-category-name > span:last-child { overflow-wrap: anywhere; }
.fixed-category { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #6f6389; }
@media (max-width: 1200px) {
  .material-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 920px) {
  .material-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 670px) {
  .library-header { padding-top: 10px; flex-wrap: wrap; gap: 8px; }
  .library-tabs { min-height: 34px; }
  .library-search { width: 100%; margin: 2px 0 12px; }
  .library-header, .category-bar, .library-body { padding-inline: 12px; }
  .category-bar { flex-wrap: wrap; }
  .material-grid { grid-template-columns: minmax(0, 1fr); }
  .preview-layout { grid-template-columns: minmax(0, 1fr); }
}
</style>
