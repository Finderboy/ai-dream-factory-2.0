<template>
  <a-modal
    :open="open"
    :title="entry?.id ? '编辑提示词' : '新增提示词'"
    :width="440"
    ok-text="保存"
    cancel-text="取消"
    :ok-button-props="{ disabled: !canSave }"
    @update:open="emit('update:open', $event)"
    @ok="save"
  >
    <div class="manual-prompt-fields">
      <div class="manual-prompt-field">
        <label for="manual-prompt-knowledge">知识库 <small>选填</small></label>
        <a-select
          id="manual-prompt-knowledge"
          v-model:value="knowledgeId"
          :options="knowledgeOptions"
          placeholder="未关联知识库"
          show-search
          option-filter-prop="label"
          allow-clear
        />
      </div>
      <div class="manual-prompt-field">
        <label for="manual-prompt-category">提示词分类 <small>选填</small></label>
        <a-select
          id="manual-prompt-category"
          :value="category"
          :options="categoryOptions"
          placeholder="默认归入自定义视频风格类"
          allow-clear
          @change="changeCategory"
        />
      </div>
      <div class="manual-prompt-field">
        <label for="manual-prompt-template">提示词模板 <small>选填</small></label>
        <a-select
          id="manual-prompt-template"
          :value="templateId"
          :options="templateOptions"
          placeholder="请选择提示词模板"
          show-search
          option-filter-prop="label"
          allow-clear
          @change="changeTemplate"
        />
      </div>
      <div class="manual-prompt-field">
        <label for="manual-prompt-body">提示内容 <span class="required-mark" aria-hidden="true">*</span></label>
        <a-textarea
          id="manual-prompt-body"
          v-model:value="body"
          :rows="5"
          :maxlength="maxLength"
          placeholder="输入或粘贴提示词内容"
          required
        />
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { findPromptCategory, promptCategories } from '../data/promptCatalog'

const props = defineProps({
  open: Boolean,
  templates: { type: Array, default: () => [] },
  knowledgeOptions: { type: Array, default: () => [] },
  entry: { type: Object, default: null }
})
const emit = defineEmits(['update:open', 'save'])

const maxLength = 55000
const knowledgeId = ref()
const category = ref()
const templateId = ref()
const body = ref('')
const categoryOptions = promptCategories.map(({ id, label }) => ({ value: id, label }))
const knowledgeOptions = computed(() => {
  const original = props.entry?.knowledgeId
  if (!original || props.knowledgeOptions.some(({ value }) => value === original)) return props.knowledgeOptions
  return [...props.knowledgeOptions, {
    value: original,
    label: `${props.entry.knowledgeName || '知识库'}（已移除）`,
    disabled: true
  }]
})
const templateOptions = computed(() => props.templates
  .filter((template) => !category.value || template.category === category.value)
  .map(({ id, title }) => ({ value: id, label: title }))
)
const canSave = computed(() => Boolean(body.value.trim()) && body.value.length <= maxLength)

watch([() => props.open, () => props.entry], ([open, entry]) => {
  if (!open) return
  knowledgeId.value = entry?.knowledgeId || undefined
  category.value = findPromptCategory(entry?.category)?.id
  templateId.value = templateOptions.value.some(({ value }) => value === entry?.templateId)
    ? entry.templateId
    : undefined
  body.value = entry?.body || ''
}, { immediate: true })

function changeCategory(value) {
  category.value = value
  if (!templateOptions.value.some((option) => option.value === templateId.value)) {
    templateId.value = undefined
  }
}

function changeTemplate(value) {
  templateId.value = value
  const template = props.templates.find((item) => item.id === value)
  if (!category.value && template?.category) category.value = template.category
}

function save() {
  if (!canSave.value) return
  const knowledge = props.knowledgeOptions.find(({ value }) => value === knowledgeId.value)
  emit('save', {
    knowledgeId: knowledgeId.value,
    knowledgeName: knowledge?.label || (knowledgeId.value ? props.entry?.knowledgeName : undefined),
    category: category.value || 'custom',
    templateId: templateId.value || '',
    body: body.value.trim()
  })
}
</script>

<style scoped>
.manual-prompt-fields { display: grid; gap: 14px; margin: 6px 0 20px; }
.manual-prompt-field { display: grid; gap: 5px; }
.manual-prompt-field label { color: var(--text-main, #28233a); font-size: 13px; font-weight: 600; }
.manual-prompt-field small { margin-left: 3px; color: var(--text-sub, #777188); font-size: 12px; font-weight: 400; }
.manual-prompt-field :deep(.ant-select) { width: 230px; max-width: 100%; }
.required-mark { color: #d43855; }
</style>
