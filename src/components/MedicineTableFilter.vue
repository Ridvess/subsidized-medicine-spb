<script setup>
import {reactive} from "vue"
import {getDistrictList} from "@/utils/getDistrictList"

const districtList = getDistrictList()
const emit = defineEmits(['search', 'reset'])

const search = reactive({
  district: null,
  store: ''
})

function applyFilters() {
  emit('search', {
    district: search.district?.name ?? '',
    store: search.store.trim()
  })
}

function resetFilters() {
  search.district = null
  search.store = ''
  emit('reset')
}
</script>

<template>
  <div class="w-full h-auto border border-gray-300 bg-white rounded-xl shadow-md overflow-hidden dark:border-slate-700 dark:bg-slate-900 dark:shadow-slate-950/40">

    <div class="p-4 border-b border-gray-200 dark:border-slate-700">
      <h2 class="text-xl font-bold text-gray-800 dark:text-slate-100">Фильтры</h2>
    </div>

    <div class="p-4 space-y-6">
      <div>
        <h3 class="text-lg font-medium text-gray-700 mb-2 dark:text-slate-300">Район</h3>
        <v-select v-model="search.district" :options="districtList" label="name" placeholder="Выберите район..."></v-select>
      </div>

      <div>
        <h3 class="text-lg font-medium text-gray-700 mb-2 dark:text-slate-300">Аптека</h3>
        <input v-model="search.store" class="block min-w-0 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-500/20" placeholder="Введите адрес или номер аптеки...">
      </div>

      <div class="flex space-x-3 pt-2">
        <button @click="applyFilters" class="flex-1 rounded-md bg-blue-600 px-4 py-2 font-bold text-white transition duration-200 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400">
          Применить
        </button>
        <button @click="resetFilters" class="flex-1 rounded-md bg-gray-200 px-4 py-2 text-gray-800 transition duration-200 hover:bg-gray-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
          Сбросить
        </button>
      </div>
    </div>
  </div>
</template>

<style>
@import "vue-select/dist/vue-select.css";
</style>
