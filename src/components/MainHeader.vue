<script setup>
import {BuildingStorefrontIcon} from "@heroicons/vue/24/outline"
import ThemeToggle from "@/components/ThemeToggle.vue"
</script>

<template>
  <header class="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
    <div class="h-0.5 w-full bg-gradient-to-r from-blue-600 via-sky-400 to-emerald-400"></div>
    <div class="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3">
      <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 text-white shadow-sm shadow-blue-600/20">
        <BuildingStorefrontIcon class="size-5"/>
      </span>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-base font-semibold text-gray-900 sm:text-lg dark:text-slate-100">Льготные лекарства СПБ</h1>
        <p class="truncate text-xs text-gray-500 dark:text-slate-400">по данным «Здоровья Петербуржца»</p>
      </div>
      <ThemeToggle/>
    </div>
  </header>
</template>
