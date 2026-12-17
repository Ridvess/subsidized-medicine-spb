<script setup>
import {SOURCES} from "@/api"

defineProps({
  modelValue: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="w-full">
    <span id="data-source-label"
          class="mb-1.5 block text-center text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-slate-500">
      Источник данных
    </span>

    <div class="grid w-full grid-cols-2 rounded-lg bg-gray-100 p-1 dark:bg-slate-800/80" role="group" aria-labelledby="data-source-label">
      <button
          v-for="source in SOURCES"
          :key="source.id"
          @click="emit('update:modelValue', source.id)"
          type="button"
          :aria-pressed="modelValue === source.id"
          :title="source.description"
          :class="modelValue === source.id ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300' : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100'"
          class="flex items-center justify-center rounded-md px-3 py-2 text-center text-sm leading-tight font-medium transition sm:px-4">
        <span class="sm:hidden">{{ source.shortLabel }}</span>
        <span class="hidden sm:inline">{{ source.label }}</span>
      </button>
    </div>
  </div>
</template>
