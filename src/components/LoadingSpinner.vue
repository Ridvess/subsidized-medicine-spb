<script setup>
import {ArrowPathIcon} from "@heroicons/vue/24/outline"

defineProps({
  label: {
    type: String,
    default: 'Загружаем данные…',
  },
})
</script>

<template>
  <div role="status" aria-live="polite"
       class="flex flex-col items-center justify-center gap-3 rounded-xl border border-blue-100 bg-white/80 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900/80">
    <span class="relative flex size-12 items-center justify-center">
      <span class="absolute inset-0 rounded-full bg-blue-400/20 animate-pulse dark:bg-blue-500/20"></span>
      <span class="flex size-10 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
        <ArrowPathIcon class="size-5 animate-spin"/>
      </span>
    </span>
    <div>
      <p class="text-sm font-medium text-gray-700 dark:text-slate-200">{{ label }}</p>
      <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">Это может занять несколько секунд</p>
    </div>
  </div>
</template>
