<script setup>
import {MoonIcon, SunIcon} from "@heroicons/vue/24/outline"
import {useTheme} from "@/utils/useTheme"

const {isDark, setTheme} = useTheme()
</script>

<template>
  <div class="ml-auto inline-flex shrink-0 items-center rounded-lg border border-gray-200 bg-gray-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
       role="group" aria-label="Тема оформления">
    <button
        type="button"
        @click="setTheme('light')"
        :aria-pressed="!isDark"
        title="Светлая тема"
        class="flex size-7 items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        :class="!isDark
          ? 'bg-white text-amber-500 shadow-sm'
          : 'text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200'">
      <SunIcon class="size-4"/>
    </button>
    <button
        type="button"
        @click="setTheme('dark')"
        :aria-pressed="isDark"
        title="Тёмная тема"
        class="flex size-7 items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        :class="isDark
          ? 'bg-blue-600 text-white shadow-sm'
          : 'text-gray-400 hover:text-gray-600'">
      <MoonIcon class="size-4"/>
    </button>
  </div>
</template>
