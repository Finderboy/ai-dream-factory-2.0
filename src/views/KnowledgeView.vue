<template>
  <div class="asset-page knowledge-page">
    <PageHeader title="企业知识库" desc="统一维护公司资料，按产品或业务建立多个知识库。后续创作可选用相应知识库。">
      <template #actions>
        <a-button type="primary" size="large" @click="startGroup">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          新建知识库
        </a-button>
      </template>
    </PageHeader>

    <section class="asset-panel company-panel" aria-labelledby="company-title">
      <div class="editor-heading">
        <span class="editor-icon company-icon"><BankOutlined aria-hidden="true" /></span>
        <div>
          <p id="company-title" class="company-label">公司资料</p>
          <h2>{{ assetCompanyProfile.name || '请填写公司名称' }}</h2>
        </div>
      </div>
      <dl class="company-summary">
        <div><dt>联系人</dt><dd>{{ assetCompanyProfile.contact || '未填写' }}</dd></div>
        <div><dt>联系电话</dt><dd>{{ assetCompanyProfile.phone || '未填写' }}</dd></div>
        <div v-if="assetCompanyProfile.introduction" class="company-introduction">
          <dt>企业简介</dt>
          <dd :title="assetCompanyProfile.introduction">{{ assetCompanyProfile.introduction }}</dd>
        </div>
      </dl>
      <a-button @click="editCompany">
        <template #icon><EditOutlined aria-hidden="true" /></template>
        编辑公司资料
      </a-button>
    </section>

    <div class="knowledge-layout">
      <aside class="asset-panel group-panel" aria-label="知识库列表">
        <div class="group-panel-head">
          <h2>知识库列表</h2>
          <span class="group-count">{{ assetKnowledgeGroups.length }}</span>
        </div>
        <a-input v-model:value="search" placeholder="搜索知识库" aria-label="搜索知识库" allow-clear>
          <template #prefix><SearchOutlined class="group-search-icon" /></template>
        </a-input>

        <ul v-if="editingNew || visibleGroups.length" class="group-list">
          <li v-if="editingNew">
            <button class="group-item active" type="button" aria-current="true">
              <span class="group-icon"><FolderOutlined /></span>
              <span class="group-copy">
                <strong>{{ draft.name.trim() || '新建知识库' }}</strong>
                <small>待保存</small>
              </span>
            </button>
          </li>
          <li v-for="group in visibleGroups" :key="group.id" class="group-row">
            <button
              class="group-item"
              :class="{ active: group.id === activeId }"
              :aria-current="group.id === activeId ? 'true' : undefined"
              type="button"
              @click="selectGroup(group)"
            >
              <span class="group-icon"><FolderOutlined /></span>
              <span class="group-copy">
                <strong :title="group.name">{{ group.name }}</strong>
                <small>{{ group.updatedAt }} 更新</small>
              </span>
            </button>
            <a-tooltip title="删除知识库">
              <button
                type="button"
                class="group-delete"
                :aria-label="'删除知识库 ' + group.name"
                @click="removeGroup(group)"
              >
                <DeleteOutlined aria-hidden="true" />
              </button>
            </a-tooltip>
          </li>
        </ul>
        <p v-else class="group-empty">{{ search.trim() ? '没有匹配的知识库' : '暂无知识库' }}</p>
      </aside>

      <form v-if="draft" class="asset-panel knowledge-editor" @submit.prevent="saveGroup">
        <div class="editor-header">
          <div class="editor-heading">
            <span class="editor-icon"><BookOutlined /></span>
            <div>
              <h2>{{ activeGroup?.name || '新建知识库' }}</h2>
              <p>{{ activeGroup ? '填写此知识库对应的产品或业务资料' : '填写名称和资料后即可创建' }}</p>
            </div>
          </div>
          <a-button v-if="activeGroup" @click="useInScene">
            <template #icon><VideoCameraOutlined aria-hidden="true" /></template>
            在视频场景中使用
          </a-button>
        </div>

        <div class="editor-body">
          <div class="knowledge-field library-name">
            <label for="knowledge-name">知识库名称<span class="required-mark" aria-hidden="true">*</span></label>
            <a-input
              id="knowledge-name"
              v-model:value="draft.name"
              placeholder="如卡式炉产品资料库"
              :maxlength="48"
              :status="nameError ? 'error' : undefined"
              :aria-invalid="Boolean(nameError)"
              :aria-describedby="nameError ? 'knowledge-name-error' : undefined"
              aria-required="true"
              @update:value="nameError = ''"
            />
            <span v-if="nameError" id="knowledge-name-error" class="field-error" role="alert">{{ nameError }}</span>
          </div>

          <div class="writing-fields">
            <div v-for="field in writingFields" :key="field.key" class="knowledge-field">
              <label :for="'knowledge-' + field.key">{{ field.label }}</label>
              <a-textarea
                :id="'knowledge-' + field.key"
                v-model:value="draft[field.key]"
                :placeholder="field.placeholder"
                :maxlength="field.max"
                :auto-size="{ minRows: 3, maxRows: 10 }"
              />
              <span class="char-count">{{ draft[field.key].length }} / {{ field.max }}</span>
            </div>
          </div>
        </div>

        <div class="editor-footer">
          <span class="save-state" aria-live="polite">
            <template v-if="editingNew">保存后即可在视频场景中引用</template>
            <template v-else-if="isDirty"><span class="unsaved-dot"></span> 有未保存的修改</template>
            <template v-else>更新于 {{ activeGroup?.updatedAt }}</template>
          </span>
          <div class="editor-actions">
            <a-button :disabled="!editingNew && !isDirty" @click="resetDraft">{{ editingNew ? '取消' : '还原修改' }}</a-button>
            <a-button type="primary" html-type="submit" :disabled="!editingNew && !isDirty">
              <template #icon><SaveOutlined aria-hidden="true" /></template>
              {{ editingNew ? '创建知识库' : '保存修改' }}
            </a-button>
          </div>
        </div>
      </form>

      <div v-else class="asset-panel asset-empty knowledge-empty">
        <a-empty description="新建知识库，开始整理产品或业务资料">
          <a-button type="primary" @click="startGroup">新建知识库</a-button>
        </a-empty>
      </div>
    </div>

    <a-modal v-model:open="companyOpen" title="编辑公司资料" ok-text="保存公司资料" cancel-text="取消" :width="580" @ok="saveCompany">
      <div class="company-form">
        <template v-for="field in companyFields" :key="field.key">
          <div class="knowledge-field" :class="{ 'company-field-wide': field.key === 'name' }">
            <label :for="'company-' + field.key">
              {{ field.label }}<span v-if="field.key === 'name'" class="required-mark" aria-hidden="true">*</span>
            </label>
            <a-input
              :id="'company-' + field.key"
              v-model:value="companyDraft[field.key]"
              :maxlength="field.max"
              :placeholder="field.placeholder"
              :type="field.key === 'phone' ? 'tel' : 'text'"
              :status="companyErrors[field.key] ? 'error' : undefined"
              :aria-invalid="Boolean(companyErrors[field.key])"
              :aria-describedby="companyErrors[field.key] ? 'company-error-' + field.key : undefined"
              :aria-required="field.key === 'name'"
              @update:value="delete companyErrors[field.key]"
            />
            <span v-if="companyErrors[field.key]" :id="'company-error-' + field.key" class="field-error" role="alert">{{ companyErrors[field.key] }}</span>
          </div>
        </template>
        <div class="knowledge-field company-field-wide">
          <label for="company-introduction">企业简介</label>
          <a-textarea
            id="company-introduction"
            v-model:value="companyDraft.introduction"
            placeholder="填写公司主营业务、客户群体或品牌定位"
            :rows="4"
            :maxlength="2000"
            show-count
          />
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  BankOutlined,
  BookOutlined,
  DeleteOutlined,
  EditOutlined,
  FolderOutlined,
  PlusOutlined,
  SaveOutlined,
  SearchOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { assetCompanyProfile, assetKnowledgeGroups, assetToday, createAssetId } from '../data/assetStore'

const route = useRoute()
const router = useRouter()

const companyFields = [
  { key: 'name', label: '公司名称', placeholder: '输入公司名称或简称', max: 64 },
  { key: 'contact', label: '联系人', placeholder: '输入联系人姓名', max: 32 },
  { key: 'phone', label: '联系电话', placeholder: '输入手机号或座机号码', max: 32 }
]
const companyOpen = ref(false)
const companyDraft = ref({})
const companyErrors = ref({})

function editCompany() {
  companyDraft.value = { ...assetCompanyProfile.value }
  companyErrors.value = {}
  companyOpen.value = true
}

async function saveCompany() {
  const values = Object.fromEntries([...companyFields.map(({ key }) => key), 'introduction'].map((key) => [
    key, (companyDraft.value[key] || '').trim()
  ]))
  const errors = {}
  if (!values.name) errors.name = '请填写公司名称'
  const phoneDigits = values.phone.replace(/\D/g, '').length
  if (values.phone && (!/^\+?[\d()（）\-\s]+$/.test(values.phone) || phoneDigits < 5 || phoneDigits > 20)) {
    errors.phone = '请输入有效的手机号或座机号码'
  }
  companyErrors.value = errors
  const firstInvalid = Object.keys(errors)[0]
  if (firstInvalid) {
    await nextTick()
    document.getElementById('company-' + firstInvalid)?.focus()
    return
  }

  assetCompanyProfile.value = values
  companyOpen.value = false
  message.success('公司资料已保存')
}

const writingFields = [
  { key: 'productKeywords', label: '产品主词', placeholder: '每行填写一个词，如露营卡式炉', max: 1000 },
  { key: 'introduction', label: '知识库简介', placeholder: '说明本库涉及的产品线、业务或适用范围', max: 2000 },
  { key: 'sellingPoints', label: '产品卖点', placeholder: '建议每行填写一条卖点，便于在创作时引用', max: 2000 },
  { key: 'applications', label: '应用领域', placeholder: '填写适用行业、客户类型与典型使用场景', max: 2000 },
  { key: 'qualifications', label: '荣誉资质', placeholder: '填写与本库产品或业务相关的奖项、认证或资质', max: 2000 },
  { key: 'afterSales', label: '售后服务', placeholder: '填写服务渠道、保障范围或售后流程', max: 2000 }
]
const fieldKeys = ['name', ...writingFields.map(({ key }) => key)]

const search = ref('')
const activeId = ref(null)
const previousGroupId = ref(null)
const editingNew = ref(false)
const draft = ref(null)
const nameError = ref('')
const activeGroup = computed(() => assetKnowledgeGroups.value.find((group) => group.id === activeId.value))
const visibleGroups = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return assetKnowledgeGroups.value.filter((group) => group.name.toLowerCase().includes(keyword))
})
const isDirty = computed(() => Boolean(draft.value && fieldKeys.some((key) => draft.value[key] !== (activeGroup.value?.[key] ?? ''))))

function libraryDraft(group) {
  return Object.fromEntries(fieldKeys.map((key) => [key, group?.[key] ?? '']))
}

function loadGroup(group) {
  activeId.value = group?.id ?? null
  editingNew.value = false
  draft.value = group ? libraryDraft(group) : null
  nameError.value = ''
}

function canDiscardDraft() {
  if (!isDirty.value) return Promise.resolve(true)

  return new Promise((resolve) => {
    Modal.confirm({
      title: '放弃未保存的修改？',
      content: '当前填写的内容将被清除。',
      okText: '放弃修改',
      cancelText: '继续编辑',
      onOk: () => resolve(true),
      onCancel: () => resolve(false)
    })
  })
}

async function selectGroup(group) {
  if (group.id !== activeId.value && await canDiscardDraft()) loadGroup(group)
}

async function startGroup() {
  if (editingNew.value || !(await canDiscardDraft())) return
  search.value = ''
  previousGroupId.value = activeId.value
  activeId.value = null
  editingNew.value = true
  draft.value = libraryDraft()
  nameError.value = ''
  await nextTick()
  document.getElementById('knowledge-name')?.focus()
}

async function resetDraft() {
  if (!(await canDiscardDraft())) return
  const previousGroup = assetKnowledgeGroups.value.find((group) => group.id === previousGroupId.value)
  loadGroup(activeGroup.value ?? previousGroup ?? assetKnowledgeGroups.value[0])
}

async function saveGroup() {
  const values = Object.fromEntries(fieldKeys.map((key) => [key, draft.value[key].trim()]))
  const duplicate = assetKnowledgeGroups.value.some((group) => (
    group.id !== activeId.value && group.name.toLowerCase() === values.name.toLowerCase()
  ))
  nameError.value = !values.name ? '请填写知识库名称' : duplicate ? '已存在同名知识库，请换一个名称' : ''
  if (nameError.value) {
    await nextTick()
    document.getElementById('knowledge-name')?.focus()
    return
  }

  const group = {
    ...values,
    id: activeId.value ?? createAssetId('knowledge'),
    updatedAt: assetToday()
  }
  const isNew = editingNew.value
  if (isNew) {
    assetKnowledgeGroups.value.unshift(group)
  } else {
    assetKnowledgeGroups.value = assetKnowledgeGroups.value.map((item) => item.id === group.id ? group : item)
  }
  search.value = ''
  loadGroup(group)
  message.success(isNew ? '知识库已创建' : '修改已保存')
}

function removeGroup(group) {
  if (!group) return

  const deletingDraft = group.id === activeId.value && isDirty.value
  Modal.confirm({
    title: '删除知识库？',
    content: deletingDraft
      ? '「' + group.name + '」中的资料将一并删除，当前修改也将丢弃。'
      : '「' + group.name + '」中的资料将一并删除。引用此库的场景需要重新选择知识库。',
    okText: '确认删除',
    okType: 'danger',
    cancelText: '取消',
    autoFocusButton: 'cancel',
    onOk() {
      const index = assetKnowledgeGroups.value.findIndex((item) => item.id === group.id)
      if (index === -1) return

      assetKnowledgeGroups.value = assetKnowledgeGroups.value.filter((item) => item.id !== group.id)
      if (activeId.value === group.id) {
        const nearbyGroup = assetKnowledgeGroups.value[index] ?? assetKnowledgeGroups.value[index - 1]
        const nextGroup = visibleGroups.value.includes(nearbyGroup) ? nearbyGroup : visibleGroups.value[0]
        if (!nextGroup) search.value = ''
        loadGroup(nextGroup ?? nearbyGroup)
      }
      if (route.query.focus === group.id) {
        router.replace({ query: { ...route.query, focus: undefined } })
      }
      message.success('知识库已删除')
    }
  })
}

function useInScene() {
  const group = activeGroup.value
  if (group) router.push({ name: 'scene', query: { knowledge: group.id } })
}

loadGroup(assetKnowledgeGroups.value.find((group) => group.id === route.query.focus) ?? assetKnowledgeGroups.value[0])
watch(() => route.query.focus, (id) => {
  const group = assetKnowledgeGroups.value.find((item) => item.id === id)
  if (group) selectGroup(group)
})
onBeforeRouteLeave(canDiscardDraft)
</script>

<style scoped>
.company-panel {
  display: grid;
  grid-template-columns: minmax(220px, .75fr) minmax(0, 2.3fr) auto;
  align-items: center;
  gap: 20px;
  padding: 18px 22px;
  margin-bottom: 18px;
}
.company-panel .company-label { margin: 0 0 4px; color: #6e6882; font-size: 12px; }
.company-panel .editor-heading h2 { font-size: 18px; }
.company-icon { background: #eee8ff; }
.company-summary {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  min-width: 0;
  margin: 0;
  padding-inline-start: 20px;
  border-inline-start: 1px solid #eeeaf5;
}
.company-summary dt { margin-bottom: 4px; color: #6e6882; font-size: 12px; }
.company-summary dd { margin: 0; color: #302b45; font-size: 13px; }
.company-introduction { min-width: 0; flex: 1; }
.company-introduction dd { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.company-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; padding: 6px 0 12px; }
.company-field-wide { grid-column: 1 / -1; }

.knowledge-layout {
  display: grid;
  grid-template-columns: minmax(205px, 264px) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
}

.group-panel {
  padding: 18px 14px 14px;
}

.group-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0 1px 14px;
}

.group-panel-head h2,
.editor-heading h2 {
  margin: 0;
  color: #28253a;
  font-weight: 700;
}

.group-panel-head h2 { font-size: 15px; }

.group-count {
  min-width: 24px;
  border-radius: 16px;
  background: #f0edfa;
  padding: 2px 8px;
  color: #6651ac;
  text-align: center;
  font-size: 12px;
}

.group-panel :deep(.ant-input-affix-wrapper) {
  min-height: 36px;
  border-color: #ebe9f3;
  border-radius: 8px;
}

.group-search-icon { color: #77728a; }
.group-list { display: grid; gap: 6px; list-style: none; margin: 13px 0 0; padding: 0; }
.group-list li { min-width: 0; }

.group-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 62px;
  padding: 8px 9px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: #302b45;
  text-align: left;
  cursor: pointer;
}

.group-item:hover { background: #f8f6fc; }
.group-item.active { border-color: #e6dfff; background: #f4f0ff; }
.group-row { position: relative; }
.group-row .group-item { padding-inline-end: 38px; }

.group-delete {
  display: grid;
  place-items: center;
  position: absolute;
  inset-inline-end: 5px;
  top: 50%;
  width: 32px;
  height: 32px;
  padding: 0;
  transform: translateY(-50%);
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #70687e;
  font-size: 14px;
  cursor: pointer;
}

.group-delete:hover,
.group-delete:focus-visible { background: #fbeaf0; color: #b82f50; }

.group-icon,
.editor-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: #f1edf9;
  color: #6d56b0;
  font-size: 16px;
}

.group-item.active .group-icon { background: #e9e0ff; color: #643dcd; }
.group-copy { display: grid; flex: 1; min-width: 0; gap: 3px; }
.group-copy strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 650; }
.group-copy small, .group-empty { color: #77728a; font-size: 11px; }
.group-empty { padding: 8px; text-align: center; }

.knowledge-editor { min-width: 0; }

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 24px;
  border-bottom: 1px solid #eeedf5;
  background: linear-gradient(110deg, #fbf9ff 0%, #fff 70%);
  border-radius: 16px 16px 0 0;
}

.editor-heading { display: flex; align-items: center; gap: 12px; min-width: 0; }
.editor-icon { width: 43px; height: 43px; border-radius: 12px; background: #eee7ff; color: #7049db; font-size: 20px; }
.editor-heading h2 { font-size: 19px; overflow-wrap: anywhere; }
.editor-heading p { margin: 4px 0 0; color: #6e6882; font-size: 12px; }

.editor-body { padding: 18px 24px 20px; }
.writing-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px 16px; }
.library-name { margin-bottom: 14px; }
.knowledge-field { display: grid; align-content: start; gap: 6px; min-width: 0; }

.knowledge-field label {
  color: #3d3751;
  font-size: 13px;
  font-weight: 600;
}

.knowledge-field :deep(.ant-input) {
  min-height: 36px;
  border-color: #e6e4ee;
  border-radius: 8px;
  color: #2d293d;
  line-height: 1.55;
}

.knowledge-field :deep(.ant-input:hover),
.knowledge-field :deep(.ant-input:focus),
.group-panel :deep(.ant-input-affix-wrapper:hover),
.group-panel :deep(.ant-input-affix-wrapper-focused) { border-color: #9a7cf3; }
.knowledge-field :deep(.ant-input-status-error) { border-color: #dc4f55; }

.required-mark { margin-left: 4px; color: #cc425d; }
.field-error { color: #b83f4c; font-size: 12px; }
.char-count { margin-left: auto; color: #77728a; font-size: 11px; font-variant-numeric: tabular-nums; }

.editor-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid #eeedf5;
  padding: 14px 24px;
}

.editor-actions { display: flex; gap: 8px; }
.save-state { display: inline-flex; align-items: center; gap: 6px; color: #77728a; font-size: 12px; }
.unsaved-dot { width: 6px; height: 6px; border-radius: 50%; background: #ae7511; }

@media (max-width: 930px) {
  .knowledge-layout { grid-template-columns: minmax(180px, .78fr) minmax(0, 1.6fr); gap: 12px; }
  .editor-header, .editor-body, .editor-footer { padding-left: 16px; padding-right: 16px; }
}

@media (max-width: 730px) {
  .knowledge-layout { grid-template-columns: minmax(0, 1fr); }
  .group-list { grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); }
}

@media (max-width: 480px) {
  .writing-fields { grid-template-columns: minmax(0, 1fr); }
}
</style>
