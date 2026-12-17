<script setup>
  import FavouriteTableMenu from './FavouriteTableMenu.vue'
  import MedicineTable from './MedicineTable.vue'
  import LoadingSpinner from './LoadingSpinner.vue'
  import {reactive, ref} from "vue"
  import {DEFAULT_SOURCE, searchMedicine as searchMedicineApi} from "@/api"

  const props = defineProps({
    source: {
      type: String,
      default: DEFAULT_SOURCE,
    },
    sourceLabel: {
      type: String,
      default: '',
    },
  })

  const data = reactive({
    response: {}
  })
  const loading = ref(false)
  const error = ref('')

  let requestId = 0

  async function searchMedicine({query, district = '', store = ''}) {
    const id = ++requestId
    loading.value = true
    error.value = ''

    try {
      const response = await searchMedicineApi({
        source: props.source,
        query,
        district,
        store,
      })
      if (id !== requestId) return
      data.response = response
    } catch (e) {
      if (id !== requestId) return
      error.value = props.sourceLabel
          ? `Не удалось загрузить данные из источника «${props.sourceLabel}». Попробуйте позже.`
          : 'Не удалось загрузить данные. Попробуйте позже.'
      data.response = {}
    } finally {
      if (id === requestId) loading.value = false
    }
  }
</script>

<template>
    <FavouriteTableMenu :source-label="sourceLabel" @search-medicine="searchMedicine"></FavouriteTableMenu>
    <LoadingSpinner v-if="loading" label="Загружаем сохранённые данные…"/>
    <div v-else-if="error" role="alert" class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">{{ error }}</div>
    <MedicineTable v-else :response="data.response"></MedicineTable>
</template>
