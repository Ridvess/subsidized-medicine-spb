<script setup>
import {computed, ref} from "vue"
import {getDistrictList} from "@/utils/getDistrictList"
import {favourites} from "@/utils/useSaveFavourite"

const props = defineProps({
  sourceLabel: {
    type: String,
    default: '',
  },
})

const districtList = getDistrictList()
const favouriteStoreList = computed(() => [...favourites.store])
const favouriteDrugList = computed(() => [...favourites.drug])
const emit = defineEmits(['searchMedicine'])

const medicine = ref('')
const district = ref(null)
const store = ref('')

function searchFavouriteMedicine() {
  emit('searchMedicine', {
    query: medicine.value,
    district: district.value?.name ?? '',
    store: store.value,
  })
}

function clearFilters() {
  medicine.value = ''
  store.value = ''
  district.value = null
}
</script>

<template>
  <div class="w-full">
    <div class="w-full h-auto p-4 border border-gray-300 rounded-md mx-auto bg-white shadow-md dark:border-slate-700 dark:bg-slate-900 dark:shadow-slate-950/40">
      <p v-if="props.sourceLabel" class="mb-3 text-xs text-gray-500 dark:text-slate-400">
        Источник данных: <span class="font-medium text-gray-700 dark:text-slate-200">{{ props.sourceLabel }}</span>
      </p>
      <label class="text-lg font-medium text-gray-700 mb-2 dark:text-slate-300">Аптека</label>
      <v-select v-model="store" :options="favouriteStoreList" placeholder="Введите адрес или номер аптеки" class="mb-2"></v-select>
      <label class="text-lg font-medium text-gray-700 mb-2 dark:text-slate-300">Льготное лекарство</label>
      <v-select v-model="medicine" :options="favouriteDrugList"  placeholder="Введите название лекарства" class="mb-2"></v-select>
      <label class="text-lg font-medium text-gray-700 mb-2 dark:text-slate-300">Район</label>
      <v-select v-model="district" :options="districtList" label="name" placeholder="Введите район" class="mb-2"></v-select>

      <div class="flex flex-row justify-stretch">
        <button @click="searchFavouriteMedicine" :disabled="!medicine" class="bg-blue-600 hover:bg-blue-700 text-white font-bold w-full py-2 px-4 mx-1 rounded disabled:cursor-not-allowed disabled:bg-gray-300 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-400">Найти</button>
        <button @click="clearFilters" class="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 mx-1 w-full rounded dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">Сбросить</button>
      </div>
    </div>
  </div>
</template>
