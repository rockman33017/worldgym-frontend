<script setup lang="ts">
import { computed, ref } from 'vue'
import type { OptionItem } from '../types'

const props = defineProps<{
  label: string
  options: OptionItem[]
  modelValue: number[]
  placeholder?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()
const keyword = ref('')

const filtered = computed(() => {
  const search = keyword.value.trim().toLocaleLowerCase('zh-TW')
  return search ? props.options.filter((option) => option.name.toLocaleLowerCase('zh-TW').includes(search)) : props.options
})

function toggle(id: number) {
  const next = props.modelValue.includes(id)
    ? props.modelValue.filter((value) => value !== id)
    : [...props.modelValue, id]
  emit('update:modelValue', next)
}
</script>

<template>
  <div class="field multiselect">
    <span class="field-label">{{ label }}</span>
    <details>
      <summary>
        <span>{{ modelValue.length ? `已選 ${modelValue.length} 項` : (placeholder ?? '不限') }}</span>
        <span aria-hidden="true">⌄</span>
      </summary>
      <div class="select-popover">
        <label class="sr-only" :for="`search-${label}`">搜尋{{ label }}</label>
        <input :id="`search-${label}`" v-model="keyword" type="search" :placeholder="`搜尋${label}`" />
        <button v-if="modelValue.length" type="button" class="text-button" @click="emit('update:modelValue', [])">清除選取</button>
        <div class="option-list">
          <label v-for="option in filtered" :key="option.id" class="check-option">
            <input type="checkbox" :checked="modelValue.includes(option.id)" @change="toggle(option.id)" />
            <span>{{ option.name }}</span>
          </label>
          <p v-if="!filtered.length" class="option-empty">沒有符合選項</p>
        </div>
      </div>
    </details>
  </div>
</template>

