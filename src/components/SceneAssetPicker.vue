<template>
  <section class="asset-panel scene-picker" :aria-labelledby="headingId" :data-kind="kind">
    <header class="picker-heading">
      <span class="heading-icon" aria-hidden="true"><component :is="step.icon" /></span>
      <div class="heading-copy">
        <div class="heading-title">
          <h2 :id="headingId">{{ step.title }}</h2>
          <span class="multi-tag">可多选</span>
        </div>
        <p>{{ step.description }}</p>
      </div>
      <span class="picked-count" :class="{ populated: selectedIds.length > 0 }" aria-live="polite">
        已选 {{ selectedIds.length }} {{ step.unit }}
      </span>
    </header>

    <div class="picker-tools">
      <div class="picker-find">
        <a-button v-if="kind === 'prompts'" size="small" class="mine-filter" :aria-pressed="onlyMine" @click="onlyMine = !onlyMine">
          <template #icon><FolderOpenOutlined aria-hidden="true" /></template>
          我的提示词
        </a-button>
        <a-input
          v-model:value="keyword"
          allow-clear
          class="picker-search"
          :placeholder="'搜索' + step.asset + '…'"
          :aria-label="'搜索' + step.asset"
          @keydown.esc="keyword = ''"
        >
          <template #prefix><SearchOutlined aria-hidden="true" /></template>
        </a-input>
      </div>
      <div class="picker-actions">
        <a-button size="small" :disabled="!visibleItems.length || pageFullySelected" @click="$emit('select-page', visibleIds)">
          全选本页
        </a-button>
        <a-button size="small" :disabled="!selectedIds.length" @click="$emit('clear')">
          清空本步
        </a-button>
        <a-button size="small" :aria-label="'刷新' + step.asset" :title="'刷新' + step.asset" @click="$emit('refresh')">
          <template #icon><ReloadOutlined aria-hidden="true" /></template>
        </a-button>
        <a-button v-if="kind === 'prompts'" size="small" class="new-prompt" @click="$emit('add-prompt')">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          粘贴提示词
        </a-button>
      </div>
    </div>

    <div v-if="categories.length" class="picker-filters" role="group" :aria-label="step.asset + '分类'">
      <button type="button" :aria-pressed="activeCategory === ''" @click="activeCategory = ''">全部</button>
      <button
        v-for="category in categories"
        :key="category"
        type="button"
        :aria-pressed="activeCategory === category"
        @click="activeCategory = category"
      >{{ category }}</button>
    </div>

    <div class="picker-content">
      <ul v-if="visibleItems.length" class="picker-grid">
        <li v-for="item in visibleItems" :key="item.id" class="picker-option" :class="{ 'has-edit': item.editable }">
          <button
            type="button"
            class="item-button"
            :aria-pressed="selectedSet.has(item.id)"
            :aria-label="item.title"
            @click="$emit('toggle', item.id)"
          >
            <span class="selection-dot" aria-hidden="true">
              <CheckOutlined v-if="selectedSet.has(item.id)" />
            </span>
            <span v-if="kind !== 'prompts'" class="item-media" :style="{ background: item.background }" aria-hidden="true">
              <img
                v-if="item.image && !failedImages.has(item.image)"
                :src="item.image"
                alt=""
                loading="lazy"
                @error="failedImages.add(item.image)"
              >
              <span v-else-if="item.emoji" class="item-emoji">{{ item.emoji }}</span>
              <component :is="step.icon" v-else class="item-placeholder" />
            </span>
            <span class="item-body">
              <span class="item-heading">
                <strong :title="item.title">{{ item.title }}</strong>
                <span v-if="kind === 'prompts' && item.category" class="item-category">{{ item.category }}</span>
              </span>
              <span v-if="kind === 'prompts' && item.description" class="item-description">{{ item.description }}</span>
              <span v-if="kind !== 'prompts' || item.meta" class="item-meta">
                <span v-if="kind !== 'prompts' && item.category" class="item-category">{{ item.category }}</span>
                <span v-if="item.meta" class="item-caption">{{ item.meta }}</span>
              </span>
            </span>
          </button>
          <button
            v-if="kind === 'prompts' && item.editable"
            class="prompt-edit"
            type="button"
            :aria-label="'编辑提示词 ' + item.title"
            @click="$emit('edit-prompt', item.id)"
          >
            <EditOutlined aria-hidden="true" /> 编辑
          </button>
        </li>
      </ul>

      <div v-else class="picker-empty">
        <span class="empty-icon" aria-hidden="true"><component :is="step.icon" /></span>
        <h3>{{ emptyTitle }}</h3>
        <a-button v-if="filtersApplied" size="small" @click="resetFilters">{{ onlyMine ? '清除搜索与分类' : '清除筛选' }}</a-button>
        <a-button v-else-if="onlyMine" size="small" @click="onlyMine = false">查看全部提示词</a-button>
        <a-button v-else-if="kind === 'prompts'" size="small" @click="$emit('add-prompt')">粘贴提示词</a-button>
      </div>
    </div>

    <footer class="picker-footer">
      <div class="picker-results">
        <span aria-live="polite">共 {{ filteredItems.length }} 项</span>
        <a-pagination
          v-if="maxPage > 1"
          v-model:current="pageNumber"
          :total="filteredItems.length"
          :page-size="step.pageSize"
          :show-size-changer="false"
          size="small"
          simple
        />
      </div>
      <div class="picker-step-actions">
        <a-button v-if="kind !== 'images'" @click="$emit('previous')">
          <template #icon><LeftOutlined aria-hidden="true" /></template>
          上一步
        </a-button>
        <a-button type="primary" @click="$emit('next')">
          {{ kind === 'prompts' ? '完成选择' : '下一步' }}
          <RightOutlined aria-hidden="true" />
        </a-button>
      </div>
    </footer>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import {
  CheckOutlined,
  EditOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  LeftOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  UserOutlined
} from '@ant-design/icons-vue'
import { promptCategories } from '../data/promptCatalog'

const props = defineProps({
  kind: { type: String, required: true, validator: (kind) => ['images', 'roles', 'prompts'].includes(kind) },
  items: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] }
})

defineEmits(['toggle', 'select-page', 'clear', 'refresh', 'previous', 'next', 'add-prompt', 'edit-prompt'])

const steps = {
  images: {
    title: '选择图片',
    asset: '图片',
    unit: '张',
    description: '从素材库选择产品图、场景图等画面参考。',
    icon: PictureOutlined,
    pageSize: 9
  },
  roles: {
    title: '选择角色',
    asset: '角色',
    unit: '个',
    description: '挑选出镜人物，支持组合公共角色和自定义角色。',
    icon: UserOutlined,
    pageSize: 8
  },
  prompts: {
    title: '选择提示词',
    asset: '提示词',
    unit: '条',
    description: '为视频选用已有提示词，或粘贴本场景专用文案。',
    icon: FileTextOutlined,
    pageSize: 6
  }
}

const keyword = ref('')
const activeCategory = ref('')
const onlyMine = ref(false)
const pageNumber = ref(1)
const failedImages = reactive(new Set())
const step = computed(() => steps[props.kind])
const headingId = computed(() => 'scene-picker-' + props.kind + '-title')
const selectedSet = computed(() => new Set(props.selectedIds))
const categories = computed(() => props.kind === 'prompts'
  ? promptCategories.map(({ label }) => label)
  : [...new Set(props.items.map(({ category }) => category).filter(Boolean))]
)
const filtersApplied = computed(() => Boolean(keyword.value.trim() || activeCategory.value))
const emptyTitle = computed(() => {
  if (filtersApplied.value) return '未找到匹配的' + step.value.asset
  return onlyMine.value ? '还没有已保存的提示词' : '暂无可选' + step.value.asset
})
const filteredItems = computed(() => {
  const query = keyword.value.trim().toLocaleLowerCase()
  return props.items.filter((item) =>
    (!onlyMine.value || item.savedPrompt) &&
    (!activeCategory.value || item.category === activeCategory.value) &&
    (!query || [item.title, item.description, item.category, item.meta].some((value) =>
      typeof value === 'string' && value.toLocaleLowerCase().includes(query)
    ))
  )
})
const maxPage = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / step.value.pageSize)))
const visibleItems = computed(() => {
  const start = (pageNumber.value - 1) * step.value.pageSize
  return filteredItems.value.slice(start, start + step.value.pageSize)
})
const visibleIds = computed(() => visibleItems.value.map(({ id }) => id))
const pageFullySelected = computed(() =>
  visibleIds.value.length > 0 && visibleIds.value.every((id) => selectedSet.value.has(id))
)

watch([keyword, activeCategory, onlyMine], () => { pageNumber.value = 1 })
watch(maxPage, (maximum) => { if (pageNumber.value > maximum) pageNumber.value = maximum })
watch(categories, (available) => {
  if (activeCategory.value && !available.includes(activeCategory.value)) activeCategory.value = ''
})
watch(() => props.kind, () => {
  onlyMine.value = false
  resetFilters()
})

function resetFilters() {
  keyword.value = ''
  activeCategory.value = ''
  pageNumber.value = 1
}
</script>

<style scoped>
.scene-picker {
  min-width: 0;
  container-type: inline-size;
}

.picker-heading,
.picker-tools,
.picker-filters,
.picker-content,
.picker-footer {
  padding-inline: 20px;
}

.picker-heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding-top: 17px;
  padding-bottom: 15px;
  border-bottom: 1px solid #eeedf4;
}

.heading-icon, .empty-icon {
  display: inline-grid;
  flex: none;
  place-items: center;
  color: #7450de;
  background: #f1ebff;
}

.heading-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  font-size: 16px;
}

.heading-copy { min-width: 0; flex: 1; }

.heading-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.heading-title h2 {
  margin: 0;
  color: #2a253e;
  font-weight: 730;
  font-size: 16px;
  line-height: 1.35;
}

.heading-copy p {
  margin: 4px 0 0;
  color: #706985;
  font-size: 12px;
  line-height: 1.5;
}

.multi-tag, .picked-count {
  display: inline-flex;
  align-items: center;
  min-height: 21px;
  padding: 2px 7px;
  border-radius: 5px;
  font-size: 11px;
  white-space: nowrap;
}

.multi-tag { background: #f1ebff; color: #6541ce; }
.picked-count { background: #f1eff7; color: #696279; font-variant-numeric: tabular-nums; }
.picked-count.populated { background: #e9f7f0; color: #167653; }

.picker-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
  padding-top: 14px;
}

.picker-find { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; min-width: 0; }
.picker-search { width: 210px; max-width: 100%; }
.picker-search :deep(.ant-input-prefix) { margin-inline-end: 6px; color: #77718b; }
.picker-find .mine-filter { height: 29px; border-color: #ded3fa; color: #6541bd; font-size: 12px; }
.picker-find .mine-filter[aria-pressed='true'] { border-color: #c4adfa; background: #f1ebff; font-weight: 650; }

.picker-actions,
.picker-filters,
.picker-step-actions,
.picker-results {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.picker-actions :deep(.ant-btn) {
  height: 29px;
  font-size: 12px;
  color: #575168;
}

.picker-actions :deep(.ant-btn:disabled) { color: #9892a7; }

.picker-actions .new-prompt {
  border-color: #ded3fa;
  background: #f8f4ff;
  color: #6541bd;
}

.picker-filters {
  padding-top: 10px;
  padding-bottom: 12px;
}

.picker-filters button {
  padding: 4px 10px;
  border: 1px solid #e9e6f0;
  border-radius: 999px;
  background: #fff;
  color: #615a73;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.picker-filters button:hover { color: #6541be; border-color: #d5c4fa; }

.picker-filters button[aria-pressed='true'] {
  border-color: #e3d8fb;
  background: #f1ebff;
  color: #603ec0;
  font-weight: 650;
}

.picker-content { padding-top: 10px; padding-bottom: 16px; }

.picker-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.scene-picker[data-kind='roles'] .picker-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.scene-picker[data-kind='prompts'] .picker-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }

.picker-option { position: relative; min-width: 0; }

.item-button {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 5px;
  border: 1px solid #e8e5f0;
  border-radius: 10px;
  background: #fff;
  color: #28243b;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color 150ms ease, background-color 150ms ease;
}

.item-button:hover { border-color: #cbb8fa; background-color: #fbf9ff; }
.item-button[aria-pressed='true'] { border-color: #8664f6; background-color: #f7f3ff; box-shadow: inset 0 0 0 1px #8664f6; }
.item-button:focus-visible { outline: 2px solid #6643d4; outline-offset: 2px; }

.selection-dot {
  z-index: 1;
  position: absolute;
  inset: 10px 10px auto auto;
  display: grid;
  place-items: center;
  width: 19px;
  height: 19px;
  border: 1px solid #d1c8e4;
  border-radius: 50%;
  background: #fff;
  color: #fff;
  font-size: 10px;
}

.item-button[aria-pressed='true'] .selection-dot { border-color: #7955ed; background-color: #7955ed; }

.item-media {
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 2 / 1;
  overflow: hidden;
  border-radius: 6px;
  background: #eee7f8;
}

.item-media img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: cover;
}

.scene-picker[data-kind='roles'] .item-media img { object-position: center 22%; }
.item-placeholder { color: #75639e; font-size: 27px; }
.item-emoji { font-size: clamp(22px, 3vw, 33px); }

.item-body { display: grid; width: 100%; min-width: 0; gap: 6px; padding: 8px 5px 5px; }

.item-heading, .item-meta {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.item-heading strong {
  overflow: hidden;
  font-size: 13px;
  font-weight: 670;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-description {
  display: -webkit-box;
  min-height: 2.9em;
  overflow: hidden;
  color: #6e6683;
  font-size: 12px;
  line-height: 1.45;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.item-category {
  display: inline-block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  padding: 2px 6px;
  border-radius: 5px;
  background: #f0edf7;
  color: #625677;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-caption {
  min-width: 0;
  overflow: hidden;
  color: #716980;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.scene-picker[data-kind='prompts'] .item-button { min-height: 113px; padding: 12px; }
.scene-picker[data-kind='prompts'] .item-body { gap: 8px; padding: 0; }
.scene-picker[data-kind='prompts'] .item-heading { padding-inline-end: 24px; }
.scene-picker[data-kind='prompts'] .item-heading strong { flex: 1; }
.scene-picker[data-kind='prompts'] .item-heading .item-category { max-width: 43%; }
.has-edit .item-button { padding-bottom: 32px !important; }

.prompt-edit {
  position: absolute;
  inset: auto 10px 6px auto;
  padding: 3px 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #6544bb;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.prompt-edit:hover { background: #eee5ff; }

.picker-empty {
  display: grid;
  min-height: 194px;
  justify-items: center;
  align-content: center;
  gap: 9px;
  color: #716980;
  text-align: center;
}

.empty-icon { width: 42px; height: 42px; border-radius: 12px; font-size: 19px; }
.picker-empty h3 { margin: 0; font-size: 14px; font-weight: 600; }

.picker-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  min-height: 57px;
  padding-block: 11px;
  border-top: 1px solid #eeedf4;
}

.picker-results { min-width: 0; color: #746d84; font-size: 12px; }

@container (max-width: 620px) {
  .picker-heading,
  .picker-tools,
  .picker-filters,
  .picker-content,
  .picker-footer { padding-inline: 13px; }

  .picker-grid,
  .scene-picker[data-kind='roles'] .picker-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@container (max-width: 500px) {
  .scene-picker[data-kind='prompts'] .picker-grid { grid-template-columns: minmax(0, 1fr); }
  .picker-search { width: 100%; }
}

@container (max-width: 345px) {
  .picker-heading { gap: 8px; }
  .heading-icon { width: 29px; height: 29px; }
  .picker-grid { gap: 8px; }
  .item-heading strong { font-size: 12px; }
  .item-caption { font-size: 10px; }
  .item-meta { flex-wrap: wrap; justify-content: flex-start; }
}

@media (prefers-reduced-motion: reduce) {
  .item-button { transition: none; }
}
</style>
