<script setup>
import {computed, reactive, ref} from 'vue'
import {DEFAULT_SOURCE, SOURCES, getSource, searchMedicine as searchMedicineApi} from '@/api'
import {favourites} from "@/utils/useSaveFavourite"
import {AdjustmentsHorizontalIcon, ArrowPathIcon, MagnifyingGlassIcon, XMarkIcon} from "@heroicons/vue/24/outline"
import MedicineTable from './MedicineTable.vue'
import MedicineTableFilter from './MedicineTableFilter.vue'
import FavouriteTable from "@/components/FavouriteTable.vue"
import CertificateNotice from "@/components/CertificateNotice.vue"
import SourceSelect from "@/components/SourceSelect.vue"
import LoadingSpinner from "@/components/LoadingSpinner.vue"

const SOURCE_KEY = 'data-source'

function readSource() {
  try {
    const stored = localStorage.getItem(SOURCE_KEY)
    return SOURCES.some(item => item.id === stored) ? stored : DEFAULT_SOURCE
  } catch (e) {
    return DEFAULT_SOURCE
  }
}

const medicine = ref('')
const showFilters = ref(false)
const tab = ref('search')
const source = ref(readSource())
const loading = ref(false)
const error = ref('')
const filters = reactive({
  district: '',
  store: ''
})
const result = reactive({
  response: {}
})

const searchInput = ref(null)
const sourceInfo = computed(() => getSource(source.value))
const savedCount = computed(() => favourites.drug.length)
const filterCount = computed(() => [filters.district, filters.store].filter(Boolean).length)

let requestId = 0

async function getMedicine() {
  const id = ++requestId
  const currentSource = sourceInfo.value
  loading.value = true
  error.value = ''

  try {
    const data = await searchMedicineApi({
      source: currentSource.id,
      query: medicine.value,
      district: filters.district,
      store: filters.store,
    })
    if (id !== requestId) return
    result.response = data
  } catch (e) {
    if (id !== requestId) return
    error.value = `Не удалось загрузить данные из источника «${currentSource.label}». Попробуйте позже.`
    result.response = {}
  } finally {
    if (id === requestId) loading.value = false
  }
}

function changeSource(value) {
  if (source.value === value) return

  source.value = value
  try {
    localStorage.setItem(SOURCE_KEY, value)
  } catch (e) {
    // localStorage может быть недоступен — выбор просто не сохранится
  }

  requestId += 1
  loading.value = false
  error.value = ''
  result.response = {}

  if (medicine.value.length >= 3) getMedicine()
}

function searchMedicine() {
  if (loading.value || medicine.value.length < 3) return
  getMedicine()
}

function clearMedicine() {
  medicine.value = ''
  searchInput.value?.focus()
}

function applyFilters(payload) {
  filters.district = payload.district
  filters.store = payload.store

  if (medicine.value.length >= 3 || filters.district || filters.store) {
    getMedicine()
  }
}

function resetFilters() {
  filters.district = ''
  filters.store = ''

  if (medicine.value.length >= 3) getMedicine()
}
</script>

<template>

  <div class="w-full min-h-screen bg-gradient-to-b from-blue-50/80 via-slate-50 to-emerald-50/50 py-6 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
    <div class="mx-auto flex w-full max-w-3xl flex-col space-y-5 px-4">
      <CertificateNotice/>

      <div class="mx-auto w-full max-w-lg space-y-2">
        <SourceSelect :model-value="source" @update:model-value="changeSource"/>

        <div class="grid w-full grid-cols-2 rounded-lg bg-gray-100 p-1 dark:bg-slate-800/80" role="tablist" aria-label="Разделы">
          <button
              @click="tab = 'search'"
              role="tab"
              :aria-selected="tab === 'search'"
              :class="tab === 'search' ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300' : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100'"
              class="flex items-center justify-center rounded-md px-3 py-2 text-center text-sm leading-tight font-medium transition sm:px-4">
            Поиск лекарств
          </button>
          <button
              @click="tab = 'favourite'"
              role="tab"
              :aria-selected="tab === 'favourite'"
              :class="tab === 'favourite' ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300' : 'text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100'"
              class="flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-center text-sm leading-tight font-medium transition sm:px-4">
            Сохранённые
            <span v-if="savedCount" class="rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">{{ savedCount }}</span>
          </button>
        </div>
      </div>

      <div v-if="tab === 'search'" class="flex w-full flex-col space-y-3" role="tabpanel" aria-label="Поиск лекарств">
        <div class="flex w-full flex-col gap-2 sm:flex-row">
          <div class="relative flex-1">
            <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-400 dark:text-slate-500"/>
            <input
                ref="searchInput"
                v-model="medicine"
                @keyup.enter="searchMedicine"
                type="text"
                placeholder="Введите название лекарства..."
                aria-label="Название лекарства"
                autocomplete="off"
                class="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-500/20">
            <button
                v-if="medicine"
                @click="clearMedicine"
                type="button"
                aria-label="Очистить поле"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300">
              <XMarkIcon class="size-4"/>
            </button>
          </div>

          <button
              @click="searchMedicine"
              :disabled="medicine.length < 3 || loading"
              class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:opacity-60 sm:w-auto sm:min-w-28 dark:bg-blue-500 dark:hover:bg-blue-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-400">
            <ArrowPathIcon v-if="loading" class="size-4 animate-spin"/>
            {{ loading ? 'Ищем…' : 'Поиск' }}
          </button>

          <button
              @click="showFilters = !showFilters"
              :aria-expanded="showFilters"
              class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition sm:w-auto"
              :class="showFilters || filterCount
                ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'">
            <AdjustmentsHorizontalIcon class="size-4"/>
            Фильтры
            <span v-if="filterCount" class="rounded-full bg-blue-600 px-1.5 py-0.5 text-xs font-semibold text-white dark:bg-blue-500">{{ filterCount }}</span>
          </button>
        </div>

        <p v-if="medicine.length > 0 && medicine.length < 3" class="text-xs text-gray-500 dark:text-slate-400">Минимум 3 символа</p>

        <MedicineTableFilter v-if="showFilters" @search="applyFilters" @reset="resetFilters"></MedicineTableFilter>

        <LoadingSpinner v-if="loading" label="Загружаем данные о лекарствах…"/>
        <div v-else-if="error" role="alert" class="space-y-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <p>{{ error }}</p>
          <p class="text-xs text-red-700/80 dark:text-red-300/80">
            Если ошибка повторяется, проверьте, что браузер доверяет сертификату Минцифры —
            <a href="https://www.gosuslugi.ru/crt" target="_blank" rel="noopener noreferrer"
               class="font-medium underline underline-offset-2 hover:text-red-900 dark:hover:text-red-200">инструкция по установке</a>.
          </p>
        </div>
        <MedicineTable v-else :response="result.response"></MedicineTable>
      </div>
      <div v-else class="flex w-full flex-col space-y-3" role="tabpanel" aria-label="Сохранённые лекарства">
        <FavouriteTable :source="source" :source-label="sourceInfo.label"></FavouriteTable>
      </div>
    </div>
  </div>

</template>

<style>
/*TODO maybe use this for background*/
.background-image {
  background-color: #f9f9f9;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cg fill-rule='evenodd'%3E%3Cg fill='%23bfbfbf' fill-opacity='0.4'%3E%3Cpath d='M0 38.59l2.83-2.83 1.41 1.41L1.41 40H0v-1.41zM0 1.4l2.83 2.83 1.41-1.41L1.41 0H0v1.41zM38.59 40l-2.83-2.83 1.41-1.41L40 38.59V40h-1.41zM40 1.41l-2.83 2.83-1.41-1.41L38.59 0H40v1.41zM20 18.6l2.83-2.83 1.41 1.41L21.41 20l2.83 2.83-1.41 1.41L20 21.41l-2.83 2.83-1.41-1.41L18.59 20l-2.83-2.83 1.41-1.41L20 18.59z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
}
</style>
