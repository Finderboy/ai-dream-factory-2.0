<template>
  <section class="asset-panel scene-list" aria-labelledby="scene-list-heading">
    <header class="scene-list-header">
      <div class="scene-list-heading">
        <h2 id="scene-list-heading">场景列表</h2>
        <span class="scene-list-count" aria-live="polite">共 {{ filteredScenes.length }} 个</span>
      </div>
      <div class="scene-list-filters">
        <a-input
          v-model:value="search"
          aria-label="搜索场景名称"
          class="scene-list-search"
          placeholder="搜索场景名称"
          allow-clear
        >
          <template #prefix><SearchOutlined aria-hidden="true" /></template>
        </a-input>
        <label class="scene-list-sr-only" for="scene-list-status-filter">筛选场景状态</label>
        <a-select
          id="scene-list-status-filter"
          v-model:value="status"
          class="scene-list-status"
          :options="statusOptions"
        />
      </div>
    </header>

    <a-table
      class="scene-list-table"
      :columns="columns"
      :data-source="filteredScenes"
      :pagination="pagination"
      :show-sorter-tooltip="false"
      row-key="id"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <div v-if="column.key === 'name'" class="scene-name-cell">
          <span class="scene-list-icon" aria-hidden="true"><AppstoreOutlined /></span>
          <div class="scene-name-copy">
            <span class="scene-name-text">{{ record.name }}</span>
            <div v-if="record.size || record.duration" class="scene-video-spec">{{ formatSpecs(record) }}</div>
            <div class="scene-counts-compact">
              {{ countOf(record, 'imageIds') }} 张图片 · {{ countOf(record, 'roleIds') }} 个角色 · {{ countOf(record, 'promptIds') }} 条提示词
            </div>
            <span class="scene-status scene-status-compact" :class="record.status">{{ statusTitle(record.status) }}</span>
          </div>
        </div>
        <span v-else-if="column.key === 'images'" class="scene-list-number">{{ countOf(record, 'imageIds') }} 张</span>
        <span v-else-if="column.key === 'roles'" class="scene-list-number">{{ countOf(record, 'roleIds') }} 个</span>
        <span v-else-if="column.key === 'prompts'" class="scene-list-number">{{ countOf(record, 'promptIds') }} 条</span>
        <span v-else-if="column.key === 'total'" class="scene-list-number scene-list-total">{{ countTotal(record) }} 项</span>
        <time v-else-if="column.key === 'createdAt'" class="scene-list-time" :datetime="record.createdAt?.replace(' ', 'T')">
          {{ record.createdAt || '—' }}
        </time>
        <div v-else-if="column.key === 'status'" class="scene-status-control">
          <a-switch
            size="small"
            :checked="record.status === 'active'"
            :aria-label="'启用场景 ' + record.name"
            @change="checked => emit('toggle-status', record.id, checked)"
          />
          <span class="scene-status" :class="record.status">{{ statusTitle(record.status) }}</span>
        </div>
        <div v-else-if="column.key === 'actions'" class="scene-list-actions">
          <a-button type="link" size="small" class="scene-edit-button" @click="emit('edit', record.id)">
            <template #icon><EditOutlined aria-hidden="true" /></template>
            编辑
          </a-button>
          <a-dropdown :trigger="['click']">
            <a-button type="text" size="small" :aria-label="'更多操作 · ' + record.name" title="更多操作">
              <template #icon><EllipsisOutlined aria-hidden="true" /></template>
            </a-button>
            <template #overlay>
              <a-menu>
                <a-menu-item v-if="record.status === 'active'" key="use" @click="emit('use', record.id)">
                  <VideoCameraOutlined aria-hidden="true" /> 用于创作
                </a-menu-item>
                <a-menu-item key="copy" @click="emit('duplicate', record.id)">
                  <CopyOutlined aria-hidden="true" /> 复制
                </a-menu-item>
                <a-menu-item key="remove" danger @click="confirmRemoval(record)">
                  <DeleteOutlined aria-hidden="true" /> 删除
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
      </template>

      <template #emptyText>
        <a-empty
          class="scene-list-empty"
          :description="scenes.length ? '未找到匹配的场景' : '还没有保存的场景'"
        >
          <a-button v-if="scenes.length" @click="resetFilters">清除筛选</a-button>
          <a-button v-else type="primary" @click="emit('create')">新建场景</a-button>
        </a-empty>
      </template>
    </a-table>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Modal } from 'ant-design-vue'
import {
  AppstoreOutlined, CopyOutlined, DeleteOutlined, EditOutlined,
  EllipsisOutlined, SearchOutlined, VideoCameraOutlined
} from '@ant-design/icons-vue'
import { videoSceneStatusOptions } from '../data/sceneWorkspace'

const props = defineProps({
  scenes: { type: Array, required: true }
})
const emit = defineEmits(['edit', 'duplicate', 'remove', 'use', 'create', 'toggle-status'])

const search = ref('')
const status = ref('all')
const page = ref(1)
const pageSize = 8
const statusOptions = [{ value: 'all', label: '全部状态' }, ...videoSceneStatusOptions]
const statusTitle = (value) => videoSceneStatusOptions.find((option) => option.value === value)?.label ?? '草稿'
const compareCreatedAt = (a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || ''))

const filteredScenes = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase('zh-CN')
  return props.scenes.filter((item) => (
    (status.value === 'all' || item.status === status.value) &&
    item.name.toLocaleLowerCase('zh-CN').includes(keyword)
  )).sort((a, b) => compareCreatedAt(b, a))
})

const countOf = (scene, key) => scene[key]?.length ?? 0
const countTotal = (scene) => countOf(scene, 'imageIds') + countOf(scene, 'roleIds') + countOf(scene, 'promptIds')
const formatSpecs = (scene) => [scene.size, scene.duration && `${scene.duration} 秒`].filter(Boolean).join(' · ')
const columns = [
  { title: '场景名称', key: 'name', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name, 'zh-CN') },
  { title: '图片', key: 'images', width: 69, responsive: ['lg'] },
  { title: '角色', key: 'roles', width: 69, responsive: ['lg'] },
  { title: '提示词', key: 'prompts', width: 78, responsive: ['lg'] },
  { title: '合计', key: 'total', width: 85, responsive: ['md'], sorter: (a, b) => countTotal(a) - countTotal(b) },
  {
    title: '创建时间', key: 'createdAt', width: 154, responsive: ['lg'], defaultSortOrder: 'descend',
    sorter: compareCreatedAt
  },
  { title: '状态', key: 'status', width: 132, responsive: ['md'] },
  { title: '操作', key: 'actions', width: 112 }
]

const pagination = computed(() => ({
  current: page.value,
  pageSize,
  hideOnSinglePage: true,
  showSizeChanger: false,
  onChange: (current) => { page.value = current }
}))

watch([search, status], () => { page.value = 1 })
watch(() => filteredScenes.value.length, (count) => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(count / pageSize)))
})

function resetFilters() {
  search.value = ''
  status.value = 'all'
}

function confirmRemoval(record) {
  Modal.confirm({
    title: '删除这个场景？',
    content: `将从场景列表中移除「${record.name}」。`,
    okText: '删除场景',
    cancelText: '取消',
    okButtonProps: { danger: true },
    autoFocusButton: 'cancel',
    onOk: () => emit('remove', record.id)
  })
}
</script>

<style scoped>
.scene-list { min-width: 0; padding: 19px 20px 20px; }
.scene-list-header,
.scene-list-heading,
.scene-list-filters,
.scene-name-cell,
.scene-list-actions { display: flex; align-items: center; }
.scene-list-header { justify-content: space-between; gap: 13px; flex-wrap: wrap; margin-bottom: 15px; }
.scene-list-heading { gap: 9px; }
.scene-list-heading h2 { margin: 0; color: #2d273d; font-size: 17px; font-weight: 730; }
.scene-list-count { border-radius: 6px; padding: 2px 7px; background: #f1edf8; color: #665b7d; font-size: 11px; white-space: nowrap; }
.scene-list-filters { gap: 8px; }
.scene-list-search { width: 214px; border-radius: 8px; }
.scene-list-search :deep(.ant-input-prefix) { margin-right: 6px; color: #756c89; }
.scene-list-status { width: 108px; }
.scene-list-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.scene-list-table :deep(.ant-table) { border: 1px solid #efecf5; border-radius: 10px; overflow: hidden; color: #353047; }
.scene-list-table :deep(.ant-table-thead > tr > th) { background: #f8f7fb; color: #5f5773; font-size: 12px; font-weight: 650; white-space: nowrap; }
.scene-list-table :deep(.ant-table-column-sorter-up.active),
.scene-list-table :deep(.ant-table-column-sorter-down.active) { color: var(--primary); }
.scene-list-table :deep(.ant-table-tbody > tr > td) { font-size: 13px; }
.scene-list-table :deep(.ant-table-tbody > tr > td.ant-table-column-sort) { background: #fdfbff; }
.scene-name-cell { gap: 10px; min-width: 0; }
.scene-list-icon { display: grid; flex: none; width: 30px; height: 30px; border-radius: 8px; place-items: center; background: #f0eaff; color: #6844d4; }
.scene-name-copy { min-width: 0; }
.scene-name-text { color: #2f293f; font-weight: 650; overflow-wrap: anywhere; }
.scene-video-spec { margin-top: 3px; color: #6b637e; font-size: 11px; font-variant-numeric: tabular-nums; }
.scene-list-number, .scene-list-time { font-variant-numeric: tabular-nums; white-space: nowrap; }
.scene-list-total { color: var(--primary-deep); font-weight: 700; }
.scene-list-time { color: #6b637e; }
.scene-status { display: inline-flex; padding: 2px 7px; border-radius: 6px; background: #fff2df; color: #8c551f; font-size: 11px; font-weight: 600; white-space: nowrap; }
.scene-status.active { background: #e8f8ee; color: #237349; }
.scene-status.inactive { background: #efedf2; color: #64606d; }
.scene-status-control { display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.scene-status-control :deep(.ant-switch) { flex-shrink: 0; }
.scene-counts-compact, .scene-status-compact { display: none; }
.scene-list-actions { gap: 2px; white-space: nowrap; }
.scene-list-actions .scene-edit-button { color: var(--primary-deep); font-size: 12px; }
.scene-list-actions :deep(.scene-edit-button .anticon) { margin-inline-end: 4px; }
.scene-list-empty { padding: 32px 8px; }

@media (max-width: 991px) {
  .scene-counts-compact { display: block; margin-top: 4px; color: #6e657e; font-size: 11px; line-height: 1.45; }
}

@media (max-width: 767px) {
  .scene-list { padding: 14px 12px; }
  .scene-list-filters { flex: 1 0 100%; }
  .scene-list-search { flex: 1; width: 0; }
  .scene-status-compact { display: inline-flex; margin-top: 5px; }
  .scene-list-icon { display: none; }
  .scene-list-table :deep(.ant-table-tbody > tr > td) { padding-inline: 8px; }
}
</style>
