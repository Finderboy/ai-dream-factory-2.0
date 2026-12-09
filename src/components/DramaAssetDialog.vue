<template>
  <a-modal
    :open="open"
    :title="mode === 'generate' ? `AI 生成${categoryLabel}` : '历史资源图替换'"
    :width="mode === 'generate' ? 520 : 760"
    :footer="null"
    centered
    @update:open="emit('update:open', $event)"
  >
    <form v-if="mode === 'generate'" class="generate-form" @submit.prevent="submitGeneration">
      <div class="asset-form-field">
        <label for="drama-generation-name">资源名称</label>
        <a-input
          id="drama-generation-name"
          v-model:value="name"
          :maxlength="40"
          :readonly="Boolean(asset)"
          :placeholder="`输入${categoryLabel}名称`"
          required
        />
      </div>
      <div class="asset-form-field">
        <label for="drama-generation-prompt">画面提示词</label>
        <a-textarea
          id="drama-generation-prompt"
          v-model:value="prompt"
          :rows="4"
          :maxlength="1000"
          :placeholder="promptExamples[categoryLabel] || '描述画面内容和风格。'"
          required
        />
      </div>
      <p class="dialog-note">原型使用示例图片演示生成流程，结果会保存到历史资源。</p>
      <div class="dialog-actions">
        <a-button @click="closeDialog">取消</a-button>
        <a-button type="primary" html-type="submit" :disabled="!name.trim() || !prompt.trim()">
          <ThunderboltOutlined aria-hidden="true" /> 生成并使用
        </a-button>
      </div>
    </form>

    <div v-else class="history-picker">
      <p v-if="asset" class="dialog-note">选择同类历史图片，替换「{{ asset.name || `新${categoryLabel}` }}」的当前图片。</p>
      <div v-if="history.length" class="history-grid" role="group" :aria-label="`${categoryLabel}历史资源`">
        <button
          v-for="item in history"
          :key="item.id"
          class="history-card"
          type="button"
          :aria-pressed="item.id === selectedId"
          :disabled="item.id === asset?.historyId"
          @click="selectedId = item.id"
        >
          <span class="history-thumb">
            <img v-if="item.image" :src="item.image" alt="" loading="lazy" />
            <span v-else class="history-placeholder"><PictureOutlined aria-hidden="true" /></span>
            <span class="history-origin">AI 生成</span>
            <span v-if="item.id === asset?.historyId" class="history-current">正在使用</span>
            <CheckCircleFilled v-else-if="item.id === selectedId" class="history-check" aria-hidden="true" />
          </span>
          <strong class="history-name" :title="item.name">{{ item.name }}</strong>
          <small v-if="item.prompt" class="history-prompt" :title="item.prompt">{{ item.prompt }}</small>
          <time v-if="item.createdAt" :datetime="item.createdAt">{{ formatDramaTime(item.createdAt) }}</time>
        </button>
      </div>
      <a-empty v-else class="history-empty" :description="`暂无${categoryLabel}历史资源，AI 生成后会显示在这里。`" />
      <div class="dialog-actions">
        <a-button @click="closeDialog">取消</a-button>
        <a-button type="primary" :disabled="!selectedEntry" @click="submitReplacement">替换图片</a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { CheckCircleFilled, PictureOutlined, ThunderboltOutlined } from '@ant-design/icons-vue'
import { formatDramaTime } from '../data/dramaWorkspace'

const props = defineProps({
  open: Boolean,
  mode: { type: String, default: 'generate' },
  categoryLabel: { type: String, default: '素材' },
  asset: { type: Object, default: null },
  history: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:open', 'generate', 'replace'])

const promptExamples = {
  角色: '例如：短发青年，深灰风衣，柔和侧光。',
  场景: '例如：夜间森林营地，暖色帐篷灯照亮草坪。',
  道具: '例如：旧铜怀表，磨损的金属表盖和细链。'
}
const name = ref('')
const prompt = ref('')
const selectedId = ref(null)
const selectedEntry = computed(() => props.history.find(({ id }) => id === selectedId.value && id !== props.asset?.historyId))

watch([() => props.open, () => props.mode, () => props.asset], ([open]) => {
  if (!open) return
  const asset = props.asset
  name.value = asset ? asset.name?.trim() || `新${props.categoryLabel}` : ''
  prompt.value = asset?.description || ''
  selectedId.value = null
}, { immediate: true })

function closeDialog() {
  emit('update:open', false)
}

function submitGeneration() {
  const payload = { name: name.value.trim(), prompt: prompt.value.trim() }
  if (!payload.name || !payload.prompt) return
  emit('generate', payload)
}

function submitReplacement() {
  if (selectedEntry.value) emit('replace', selectedEntry.value)
}
</script>

<style scoped>
.generate-form, .history-picker { display: grid; gap: 14px; padding-top: 6px; }
.asset-form-field { display: grid; gap: 6px; }
.asset-form-field label { color: var(--text-main); font-size: 13px; font-weight: 650; }
.dialog-note { margin: 0; color: var(--text-sub); font-size: 13px; line-height: 1.55; }
.dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
.history-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-content: start;
  gap: 10px;
  max-height: min(55vh, 460px);
  overflow-y: auto;
  padding: 2px 3px 4px;
}
.history-card {
  display: grid;
  gap: 5px;
  min-width: 0;
  align-content: start;
  padding: 7px;
  border: 1px solid #e8e3f1;
  border-radius: 10px;
  background: #fbfafd;
  color: var(--text-main);
  text-align: left;
  cursor: pointer;
}
.history-card[aria-pressed='true'] { border-color: var(--primary); background: #f4eeff; }
.history-card:hover:not(:disabled) { border-color: var(--primary); }
.history-card:focus-visible { outline: 2px solid var(--primary-deep); outline-offset: 1px; }
.history-card:disabled { cursor: default; }
.history-thumb {
  position: relative;
  display: block;
  overflow: hidden;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 6px;
  background: #f1ecf8;
}
.history-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.history-placeholder { display: grid; height: 100%; place-items: center; color: var(--primary); }
.history-origin, .history-current, .history-check { position: absolute; border-radius: 5px; }
.history-origin, .history-current { padding: 2px 5px; font-size: 11px; line-height: 1.35; }
.history-origin { top: 6px; left: 6px; color: #fff; background: #34244ae8; }
.history-current { right: 6px; bottom: 6px; color: #4e3683; background: #f5ecff; }
.history-check { top: 6px; right: 6px; color: #fff; background: var(--primary-deep); }
.history-name, .history-prompt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.history-name { font-size: 13px; }
.history-prompt, .history-card time { color: #746e80; font-size: 11px; line-height: 1.4; }
.history-empty { margin: 14px 0; }
</style>
