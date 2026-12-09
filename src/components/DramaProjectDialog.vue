<template>
  <a-modal
    :open="open"
    title="创建项目"
    :width="820"
    :footer="null"
    centered
    @update:open="emit('update:open', $event)"
  >
    <form class="project-form" @submit.prevent="submitProject">
      <div class="project-field">
        <label for="drama-project-name">项目名称</label>
        <a-input id="drama-project-name" v-model:value="name" placeholder="输入项目名称" :maxlength="80" allow-clear required />
      </div>

      <fieldset class="project-field">
        <legend>画面比例</legend>
        <div class="ratio-options">
          <label v-for="option in ratios" :key="option.value" class="ratio-option" :class="{ selected: ratio === option.value }">
            <input v-model="ratio" type="radio" name="drama-ratio" :value="option.value" />
            <span class="ratio-icon" :class="option.iconClass" aria-hidden="true"></span>
            <span>{{ option.label }}</span>
            <span class="ratio-value">{{ option.value }}</span>
          </label>
        </div>
      </fieldset>

      <div class="project-field">
        <div class="field-label">分镜视频生成方式</div>
        <div class="model-option">
          <AppstoreOutlined aria-hidden="true" />
          本地模型
        </div>
      </div>

      <fieldset class="project-field">
        <legend>画面风格</legend>
        <div class="style-options">
          <label v-for="style in dramaStyles" :key="style.id" class="style-option" :class="{ selected: selectedStyle === style.id }">
            <input v-model="selectedStyle" type="radio" name="drama-style" :value="style.id" />
            <img :src="style.image" alt="" />
            <span class="style-name">{{ style.label }}</span>
            <span v-if="selectedStyle === style.id" class="style-check" aria-hidden="true"><CheckOutlined /></span>
          </label>
        </div>
      </fieldset>

      <div class="form-actions">
        <a-button @click="emit('update:open', false)">取消</a-button>
        <a-button type="primary" html-type="submit" :disabled="!name.trim() || !selectedStyle">创建项目</a-button>
      </div>
    </form>
  </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { AppstoreOutlined, CheckOutlined } from '@ant-design/icons-vue'
import { dramaStyles } from '../data/dramaWorkspace'

const props = defineProps({ open: Boolean })
const emit = defineEmits(['update:open', 'create'])

const ratios = [
  { label: '横屏', value: '16:9', iconClass: 'landscape' },
  { label: '竖屏', value: '9:16', iconClass: 'portrait' }
]
const name = ref('')
const ratio = ref('16:9')
const selectedStyle = ref('')

watch(() => props.open, (open) => {
  if (!open) return
  name.value = `新项目 ${new Date().toLocaleString('sv-SE')}`
  ratio.value = '16:9'
  selectedStyle.value = dramaStyles[0]?.id || ''
}, { immediate: true })

function submitProject() {
  const projectName = name.value.trim()
  if (!projectName || !selectedStyle.value) return
  emit('create', { name: projectName, ratio: ratio.value, model: 'local', style: selectedStyle.value })
}
</script>

<style scoped>
.project-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 10px;
}
.project-field {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.project-field > label,
.project-field > legend,
.field-label {
  display: block;
  float: none;
  width: auto;
  margin: 0 0 7px;
  color: var(--text-main);
  font-size: 13px;
  font-weight: 650;
}
.project-field :deep(.ant-input-affix-wrapper) {
  width: min(380px, 100%);
}
.ratio-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ratio-option,
.model-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 7px 12px;
  border: 1px solid #e7e2f0;
  border-radius: 8px;
  background: #faf9fc;
  color: #464057;
  white-space: nowrap;
}
.ratio-option { position: relative; cursor: pointer; }
.ratio-option:hover { border-color: #b4a4ec; }
.ratio-option.selected,
.model-option {
  border-color: #d6c7fa;
  background: #f3edff;
  color: var(--primary-deep);
}
.ratio-value { font-size: 12px; }
.ratio-icon { flex: none; border: 1.5px solid currentColor; border-radius: 3px; }
.ratio-icon.landscape { width: 16px; height: 10px; }
.ratio-icon.portrait { width: 10px; height: 16px; }
.style-options {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 9px;
}
.style-option {
  position: relative;
  display: flex;
  align-items: flex-end;
  min-width: 0;
  min-height: 70px;
  aspect-ratio: 1.32;
  isolation: isolate;
  overflow: hidden;
  border: 2px solid transparent;
  border-radius: 9px;
  background: #5f4b85;
  cursor: pointer;
}
.ratio-option input,
.style-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.style-option:hover,
.style-option.selected { border-color: var(--primary); }
.ratio-option:has(input:focus-visible),
.style-option:has(input:focus-visible) {
  outline: 2px solid var(--primary-deep);
  outline-offset: 2px;
}
.style-option img {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.style-name {
  width: 100%;
  padding: 11px 5px 5px;
  background: linear-gradient(transparent, #231833eb);
  color: #fff;
  font-size: 12px;
  font-weight: 630;
  line-height: 1.25;
  text-align: center;
}
.style-check {
  position: absolute;
  top: 5px;
  right: 5px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 50%;
  background: var(--primary-deep);
  color: #fff;
  font-size: 10px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 2px;
}
@media (max-width: 680px) {
  .style-options { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@media (max-width: 460px) {
  .style-options { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
