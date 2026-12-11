<template>
  <a-radio-group :value="modelValue" aria-label="视频展示方式" @update:value="$emit('update:modelValue', $event)">
    <a-radio-button value="cards"><AppstoreOutlined aria-hidden="true" /> 卡片</a-radio-button>
    <a-radio-button value="list"><UnorderedListOutlined aria-hidden="true" /> 列表</a-radio-button>
  </a-radio-group>
</template>

<script setup>
import { AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons-vue'

defineProps({
  modelValue: { type: String, required: true }
})
defineEmits(['update:modelValue'])
</script>
