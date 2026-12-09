<template>
  <div class="asset-page knowledge-page">
    <PageHeader title="企业知识库" desc="按品牌、产品或业务整理企业资料，供 AI 视频创作引用。">
      <template #actions>
        <a-button type="primary" size="large" @click="startGroup">
          <template #icon><PlusOutlined aria-hidden="true" /></template>
          新建知识库
        </a-button>
      </template>
    </PageHeader>

    <div class="knowledge-layout">
      <aside class="asset-panel group-panel" aria-label="知识库分组">
        <div class="group-panel-head">
          <h2>知识库分组</h2>
          <span class="group-count">{{ assetKnowledgeGroups.length }}</span>
        </div>
        <a-input v-model:value="search" placeholder="搜索分组" aria-label="搜索分组" allow-clear>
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
            <a-tooltip title="删除分组">
              <button
                type="button"
                class="group-delete"
                :aria-label="'删除分组 ' + group.name"
                @click="removeGroup(group)"
              >
                <DeleteOutlined aria-hidden="true" />
              </button>
            </a-tooltip>
          </li>
        </ul>
        <p v-else class="group-empty">{{ search.trim() ? '没有匹配的分组' : '暂无知识库分组' }}</p>
      </aside>

      <form v-if="draft" class="asset-panel knowledge-editor" @submit.prevent="saveGroup">
        <div class="editor-header">
          <div class="editor-heading">
            <span class="editor-icon"><BookOutlined /></span>
            <div>
              <h2>{{ activeGroup?.name || '新建知识库' }}</h2>
              <p>{{ activeGroup ? '维护此分组的企业资料' : '填写企业资料后创建分组' }}</p>
            </div>
          </div>
          <a-dropdown v-if="activeGroup" :trigger="['click']">
            <a-button type="text" aria-label="知识库操作">
              <template #icon><EllipsisOutlined /></template>
            </a-button>
            <template #overlay>
              <a-menu>
                <a-menu-item key="scene" @click="useInScene">
                  <VideoCameraOutlined aria-hidden="true" /> 在视频场景中使用
                </a-menu-item>
                <a-menu-item key="delete" danger @click="removeGroup(activeGroup)">
                  <DeleteOutlined aria-hidden="true" /> 删除分组
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>

        <div class="editor-body">
          <a-tabs v-model:activeKey="activeSection" class="knowledge-tabs" :animated="false">
            <a-tab-pane key="basic" tab="基础资料">
              <div class="basic-fields">
                <div v-for="field in basicFields" :key="field.key" class="knowledge-field">
                  <label :for="'knowledge-' + field.key">
                    {{ field.label }}<span class="required-mark" aria-hidden="true">*</span>
                  </label>
                  <a-input
                    :id="'knowledge-' + field.key"
                    v-model:value="draft[field.key]"
                    :placeholder="field.placeholder"
                    :maxlength="field.max"
                    :type="field.key === 'phone' ? 'tel' : 'text'"
                    :status="errors[field.key] ? 'error' : undefined"
                    :aria-invalid="Boolean(errors[field.key])"
                    :aria-describedby="errors[field.key] ? 'knowledge-error-' + field.key : undefined"
                    aria-required="true"
                    @change="delete errors[field.key]"
                  />
                  <span v-if="errors[field.key]" :id="'knowledge-error-' + field.key" class="field-error">{{ errors[field.key] }}</span>
                </div>
              </div>
              <div class="knowledge-field keyword-field">
                <label for="knowledge-productKeywords">产品主词</label>
                <a-textarea
                  id="knowledge-productKeywords"
                  v-model:value="draft.productKeywords"
                  placeholder="每行填写一个词，如露营卡式炉"
                  :rows="4"
                  :maxlength="productKeywordsLimit"
                />
                <div class="writing-meta">
                  <span class="char-count">{{ draft.productKeywords.length }} / {{ productKeywordsLimit }}</span>
                </div>
              </div>
            </a-tab-pane>

            <a-tab-pane key="knowledge" tab="知识资料">
              <a-tabs v-model:activeKey="activeTopic" class="knowledge-tabs topic-tabs" :animated="false">
                <a-tab-pane v-for="field in writingFields" :key="field.key" :tab="field.label">
                  <div class="knowledge-field">
                    <div class="writing-label">
                      <label :for="'knowledge-' + field.key">{{ field.label }}</label>
                      <button class="ai-button" type="button" @click="openWriter(field)">
                        <span aria-hidden="true">✦</span> AI 生成
                      </button>
                    </div>
                    <a-textarea
                      :id="'knowledge-' + field.key"
                      v-model:value="draft[field.key]"
                      :placeholder="field.placeholder"
                      :maxlength="field.max"
                      :auto-size="{ minRows: 5, maxRows: 12 }"
                    />
                    <div class="writing-meta">
                      <span class="char-count">{{ draft[field.key].length }} / {{ field.max }}</span>
                    </div>
                  </div>
                </a-tab-pane>
              </a-tabs>
            </a-tab-pane>
          </a-tabs>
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
        <a-empty description="创建分组，开始整理企业资料">
          <a-button type="primary" @click="startGroup">新建知识库</a-button>
        </a-empty>
      </div>
    </div>

    <a-modal v-model:open="writerOpen" :title="writerField ? 'AI 写作 · ' + writerField.label : 'AI 写作'" :width="560">
      <div class="writer-settings">
        <p class="writer-help">根据已有资料生成示例文案，可编辑后应用到当前栏目。</p>
        <label for="knowledge-writer-tone">文案风格</label>
        <a-select
          id="knowledge-writer-tone"
          v-model:value="writerTone"
          :options="writerTones"
        />
        <label for="knowledge-writer-facts">补充事实 <span>选填</span></label>
        <a-textarea
          id="knowledge-writer-facts"
          v-model:value="writerFacts"
          :rows="2"
          :maxlength="320"
          :placeholder="writerField?.facts"
        />
        <a-button class="generate-button" @click="generateWriting">
          <span aria-hidden="true">✦</span> {{ writerHasGenerated ? '重新生成' : '生成示例文案' }}
        </a-button>
        <template v-if="writerHasGenerated">
          <label for="knowledge-writer-result">生成结果</label>
          <a-textarea
            id="knowledge-writer-result"
            v-model:value="writerResult"
            :auto-size="{ minRows: 3, maxRows: 8 }"
            :maxlength="writerField?.max"
          />
          <p v-if="writerResult.includes('【')" class="writer-help">请将括号中的示例内容替换为实际资料。</p>
        </template>
      </div>
      <template #footer>
        <a-button @click="writerOpen = false">取消</a-button>
        <a-button type="primary" :disabled="!writerResult.trim()" @click="applyWriting">应用到栏目</a-button>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { message, Modal } from 'ant-design-vue'
import {
  BookOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  FolderOutlined,
  PlusOutlined,
  SaveOutlined,
  SearchOutlined,
  VideoCameraOutlined
} from '@ant-design/icons-vue'
import PageHeader from '../components/PageHeader.vue'
import { assetKnowledgeGroups, assetToday, createAssetId } from '../data/assetStore'

const route = useRoute()
const router = useRouter()

const basicFields = [
  { key: 'name', label: '知识库名称', placeholder: '如新品推广资料库', max: 48 },
  { key: 'shortName', label: '公司名', placeholder: '输入公司名称或简称', max: 64 },
  { key: 'phone', label: '手机号码', placeholder: '输入手机号或座机号码', max: 32 },
  { key: 'contact', label: '联系人', placeholder: '输入联系人姓名', max: 32 }
]
const writingFields = [
  { key: 'introduction', label: '企业简介', placeholder: '填写企业主营业务、客户群体或品牌定位', facts: '输入已确认的主营业务、品牌定位或服务对象', max: 2000 },
  { key: 'qualifications', label: '荣誉资质', placeholder: '填写已取得的奖项、认证或资质', facts: '输入已获得的奖项或认证及颁发机构', example: '【奖项或认证名称】\n颁发机构：【机构名称】\n取得时间：【年月】', max: 2000 },
  { key: 'sellingPoints', label: '产品卖点', placeholder: '建议每行填写一条卖点，便于在创作时引用', facts: '输入已确认的产品特点或适用场景', max: 2000 },
  { key: 'afterSales', label: '售后服务', placeholder: '填写服务渠道、保障范围或售后流程', facts: '补充实际使用的联系渠道、服务范围或办理流程', example: '服务渠道：【联系方式或入口】\n服务范围：【适用范围】\n办理流程：【办理步骤】', max: 2000 },
  { key: 'applications', label: '应用领域', placeholder: '填写适用行业、客户类型与典型使用场景', facts: '补充产品已经适用的行业、客户类型或典型使用场景', example: '适用领域：【行业或客户类型】\n使用场景：【典型使用场景】\n对应产品：【产品或服务】', max: 2000 }
]
const productKeywordsLimit = 1000
const fields = [...basicFields, { key: 'productKeywords' }, ...writingFields]
const emptyDraft = Object.fromEntries(fields.map(({ key }) => [key, '']))

const search = ref('')
const activeId = ref(null)
const previousGroupId = ref(null)
const editingNew = ref(false)
const activeSection = ref('basic')
const activeTopic = ref(writingFields[0].key)
const draft = ref(null)
const errors = ref({})
const activeGroup = computed(() => assetKnowledgeGroups.value.find((group) => group.id === activeId.value))
const visibleGroups = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return assetKnowledgeGroups.value.filter((group) => group.name.toLowerCase().includes(keyword))
})
const isDirty = computed(() => Boolean(draft.value && fields.some((field) => (
  draft.value[field.key] !== (activeGroup.value?.[field.key] ?? '')
))))

function resetTabs() {
  activeSection.value = 'basic'
  activeTopic.value = writingFields[0].key
}

function loadGroup(group, { keepTabs = false } = {}) {
  activeId.value = group?.id ?? null
  editingNew.value = false
  draft.value = group ? { ...emptyDraft, ...group } : null
  errors.value = {}
  if (!keepTabs) resetTabs()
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
  draft.value = { ...emptyDraft }
  errors.value = {}
  resetTabs()
}

async function resetDraft() {
  if (!(await canDiscardDraft())) return
  const previousGroup = assetKnowledgeGroups.value.find((group) => group.id === previousGroupId.value)
  loadGroup(activeGroup.value ?? previousGroup ?? assetKnowledgeGroups.value[0], { keepTabs: !editingNew.value })
}

async function saveGroup() {
  const values = Object.fromEntries(fields.map(({ key }) => [key, draft.value[key].trim()]))
  const validationErrors = {}
  for (const { key, label } of basicFields) {
    if (!values[key]) validationErrors[key] = '请填写' + label
  }

  const phoneDigits = values.phone.replace(/\D/g, '').length
  if (values.phone && (!/^\+?[\d()（）\-\s]+$/.test(values.phone) || phoneDigits < 5 || phoneDigits > 20)) {
    validationErrors.phone = '请输入有效的手机号或座机号码'
  }

  const duplicate = assetKnowledgeGroups.value.some((group) => (
    group.id !== activeId.value && group.name.toLowerCase() === values.name.toLowerCase()
  ))
  if (duplicate) validationErrors.name = '已存在同名知识库，请换一个名称'

  errors.value = validationErrors
  const firstInvalid = Object.keys(validationErrors)[0]
  if (firstInvalid) {
    activeSection.value = 'basic'
    await nextTick()
    document.getElementById('knowledge-' + firstInvalid)?.focus()
    return
  }

  const group = {
    ...activeGroup.value,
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
  loadGroup(group, { keepTabs: true })
  message.success(isNew ? '知识库已创建' : '修改已保存')
}

function removeGroup(group) {
  if (!group) return

  const deletingDraft = group.id === activeId.value && isDirty.value
  Modal.confirm({
    title: '删除知识库分组？',
    content: deletingDraft
      ? '「' + group.name + '」中的资料将一并删除，当前修改也将丢弃。'
      : '「' + group.name + '」中的基础资料和知识资料将一并删除。',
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
      message.success('分组已删除')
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

const writerOpen = ref(false)
const writerField = ref(null)
const writerTone = ref('business')
const writerFacts = ref('')
const writerResult = ref('')
const writerHasGenerated = ref(false)
const writerTones = [
  { value: 'business', label: '专业简洁' },
  { value: 'spoken', label: '自然口播' }
]

function openWriter(field) {
  writerField.value = field
  writerTone.value = 'business'
  writerFacts.value = ''
  writerResult.value = ''
  writerHasGenerated.value = false
  writerOpen.value = true
}

function generateWriting() {
  const field = writerField.value
  const current = draft.value[field.key].trim()
  const facts = writerFacts.value.trim()
  const company = draft.value.shortName.trim() || '【公司名】'
  const spoken = writerTone.value === 'spoken'

  if (field.key === 'introduction') {
    const summary = current || (facts ? company + '致力于提供以下产品与服务' : company + '专注于【主营业务】，为【目标客户】提供【产品或服务】')
    const segments = [summary, facts].filter(Boolean).map((segment) => segment.replace(/[。！？；.!?;]+$/, ''))
    writerResult.value = (spoken ? '简单介绍一下' + company + '。' : '') + segments.join('。') + '。'
  } else if (field.key === 'sellingPoints') {
    const source = [current, facts].filter(Boolean).join('\n')
    const points = source
      ? source.split(/[\n；;。]+/).map((point) => point.trim().replace(/^([•·-]|\d+[.、])\s*/, '')).filter(Boolean)
      : ['【核心特点】，满足【具体需求】', '适用于【使用场景】，带来【用户价值】']
    writerResult.value = points.map((point, index) => (
      spoken ? '第' + (index + 1) + '点，' + point : '• ' + point
    )).join('\n')
  } else {
    const source = [current, facts].filter(Boolean)
    const label = source.length && spoken ? [company + '的' + field.label + '如下'] : []
    writerResult.value = [...label, ...source].join('\n') || field.example
  }
  writerResult.value = writerResult.value.slice(0, field.max)
  writerHasGenerated.value = true
}

function applyWriting() {
  const text = writerResult.value.trim()
  if (!text) return
  draft.value[writerField.value.key] = text
  writerOpen.value = false
  message.success('已填入栏目')
}
</script>

<style scoped>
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
.knowledge-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 16px;
  padding: 4px;
  border: 1px solid #ebe7f3;
  border-radius: 11px;
  background: #f5f2fa;
}
.knowledge-tabs :deep(.ant-tabs-nav::before),
.knowledge-tabs :deep(.ant-tabs-ink-bar) {
  display: none;
}
.knowledge-tabs :deep(.ant-tabs-nav-list) {
  width: 100%;
  gap: 4px;
}
.knowledge-tabs :deep(.ant-tabs-tab) {
  flex: 1 1 0;
  min-width: 0;
  justify-content: center;
  padding: 7px 8px;
  border: 1px solid transparent;
  border-radius: 7px;
  color: #625c75;
  font-weight: 600;
}
.knowledge-tabs :deep(.ant-tabs-tab + .ant-tabs-tab) {
  margin-inline-start: 0;
}
.knowledge-tabs :deep(.ant-tabs-tab-active) {
  border-color: #ebe5f6;
  background: #fff;
  box-shadow: 0 1px 3px #2e1c450c;
}
.knowledge-tabs :deep(.ant-tabs-tab-active .ant-tabs-tab-btn),
.knowledge-tabs :deep(.ant-tabs-tab:hover) {
  color: var(--primary-deep);
  text-shadow: none;
}
.topic-tabs :deep(.ant-tabs-tab) {
  padding-inline: 6px;
  font-size: 13px;
}
.basic-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.knowledge-field { display: grid; align-content: start; gap: 6px; min-width: 0; }
.keyword-field { margin-top: 16px; }

.knowledge-field label,
.writer-settings label {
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
.writing-label { display: flex; align-items: center; justify-content: space-between; gap: 8px; }

.ai-button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid #eee6fc;
  border-radius: 7px;
  background: #f9f4ff;
  color: #693cba;
  font: inherit;
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
}

.ai-button:hover { border-color: #c7aff9; background: #f3e9ff; }
.writing-meta { display: flex; justify-content: space-between; gap: 8px; min-height: 15px; }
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

.writer-settings {
  display: grid;
  gap: 9px;
  margin: 14px 0 20px;
}

.writer-help { color: #6e6882; font-size: 13px; margin: 0 0 5px; }
.writer-settings label span { color: #77728a; font-weight: 400; margin-left: 5px; }
.generate-button { justify-self: start; margin-bottom: 4px; color: #693cba; }

@media (max-width: 930px) {
  .knowledge-layout { grid-template-columns: minmax(180px, .78fr) minmax(0, 1.6fr); gap: 12px; }
  .editor-header, .editor-body, .editor-footer { padding-left: 16px; padding-right: 16px; }
}

@media (max-width: 730px) {
  .knowledge-layout { grid-template-columns: minmax(0, 1fr); }
  .group-list { grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); }
}

@media (max-width: 480px) {
  .basic-fields { grid-template-columns: minmax(0, 1fr); }
  .topic-tabs :deep(.ant-tabs-nav-list) { gap: 2px; }
  .topic-tabs :deep(.ant-tabs-tab) { padding-inline: 3px; font-size: 12px; }
  .topic-tabs :deep(.ant-tabs-tab-btn) {
    white-space: normal;
    text-align: center;
    word-break: break-all;
  }
}

@media (max-width: 360px) {
  .topic-tabs :deep(.ant-tabs-tab-btn) { max-inline-size: 2em; }
}
</style>
