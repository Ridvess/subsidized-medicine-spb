<script setup>
import {computed, reactive, watch} from "vue"
import {saveFavourite, checkFavourite} from "@/utils/useSaveFavourite"
import {formatDateTime} from "@/api/normalize"
import {
  BeakerIcon,
  BuildingStorefrontIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  MapIcon,
  MapPinIcon,
  PhoneIcon,
  StarIcon,
} from "@heroicons/vue/24/outline"
import {StarIcon as StarIconSolid} from "@heroicons/vue/16/solid"

const props = defineProps({response: Object})

const newData = reactive({
  result: {}
})

const totalStores = computed(() =>
    Object.values(newData.result).reduce((sum, drug) => sum + drug.totalStores, 0))

function pluralize(count, forms) {
  const mod100 = Math.abs(count) % 100
  const mod10 = mod100 % 10
  if (mod100 > 10 && mod100 < 20) return forms[2]
  if (mod10 > 1 && mod10 < 5) return forms[1]
  if (mod10 === 1) return forms[0]
  return forms[2]
}

function storeTotal(store) {
  return (store.regionalCount || 0) + (store.federalCount || 0)
}

function yandexMapsUrl(address) {
  return `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`
}

function prepareData(data) {
  newData.result = {}
  if (!data || !Array.isArray(data.result)) return

  for (const entry of data.result) {
    const key = entry.drugName || 'Без названия'
    if (!newData.result[key]) {
      newData.result[key] = {
        drugName: key,
        isActive: false,
        storeList: [],
        totalStores: 0,
        availableStores: 0,
      }
    }

    newData.result[key].storeList.push({
      ...entry,
      isActive: false
    })
  }

  // Одинаковый порядок для всех источников: сначала аптеки с наличием.
  for (const drug of Object.values(newData.result)) {
    drug.storeList.sort((a, b) =>
        storeTotal(b) - storeTotal(a) || a.storeName.localeCompare(b.storeName, 'ru'))
    drug.totalStores = drug.storeList.length
    drug.availableStores = drug.storeList.filter(store => storeTotal(store) > 0).length
  }
}

watch(() => props.response, prepareData, {immediate: true})
</script>

<template>
  <div v-if="props.response && props.response.success && props.response.result" class="w-full">

    <template v-if="props.response.result.length">
      <p class="mb-2 px-1 text-xs text-gray-500 dark:text-slate-400">
        Найдено препаратов: <span class="font-semibold text-blue-700 dark:text-blue-300">{{ Object.keys(newData.result).length }}</span>
        · аптек: <span class="font-semibold text-blue-700 dark:text-blue-300">{{ totalStores }}</span>
      </p>

      <div class="space-y-3">
        <article
            v-for="(value, drugName, drugIndex) in newData.result"
            :key="drugName"
            class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:hover:shadow-slate-950/40">

          <div class="flex items-start gap-3 bg-gradient-to-r from-blue-50/70 via-white to-emerald-50/40 p-4 dark:from-blue-500/10 dark:via-slate-900 dark:to-emerald-500/5">
            <span class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <BeakerIcon class="size-5"/>
            </span>

            <div class="min-w-0 flex-1">
              <h3 class="text-sm font-semibold leading-snug text-gray-900 sm:text-base dark:text-slate-100">{{ value.drugName }}</h3>
              <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                <span class="inline-flex items-baseline gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:bg-slate-800 dark:text-slate-200">
                  <span class="text-sm font-bold leading-none">{{ value.totalStores }}</span>
                  <span>{{ pluralize(value.totalStores, ['аптека', 'аптеки', 'аптек']) }}</span>
                </span>
                <span v-if="value.availableStores && value.availableStores < value.totalStores"
                      class="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
                  есть в {{ value.availableStores }}
                </span>
                <span v-else-if="!value.availableStores"
                      class="rounded-full bg-gray-50 px-2 py-0.5 font-medium text-gray-500 ring-1 ring-inset ring-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
                  нет в наличии
                </span>
              </div>
            </div>

            <div class="flex shrink-0 items-center gap-1">
              <button
                  @click="saveFavourite('drug', value.drugName)"
                  :aria-label="`Сохранить «${value.drugName}» в избранное`"
                  :title="`Сохранить «${value.drugName}» в избранное`"
                  class="flex size-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-amber-400">
                <StarIconSolid v-if="checkFavourite('drug', value.drugName)" class="size-4 text-amber-500 dark:text-amber-400"/>
                <StarIcon v-else class="size-4"/>
              </button>
              <button
                  @click="value.isActive = !value.isActive"
                  :aria-expanded="value.isActive"
                  :aria-controls="`drug-stores-${drugIndex}`"
                  :aria-label="`${value.isActive ? 'Свернуть' : 'Развернуть'} список аптек`"
                  class="flex size-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-300">
                <ChevronDownIcon class="size-4 transition-transform" :class="{'rotate-180': value.isActive}"/>
              </button>
            </div>
          </div>

          <div v-show="value.isActive" :id="`drug-stores-${drugIndex}`"
               class="border-t border-gray-100 bg-gray-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
            <div class="space-y-2">
              <div
                  v-for="(store, storeIndex) in value.storeList"
                  :key="`${store.storeName}-${store.storeAddress}-${storeIndex}`"
                  class="overflow-hidden rounded-lg border bg-white transition dark:bg-slate-900"
                  :class="store.isActive ? 'border-blue-200 shadow-sm dark:border-blue-500/40 dark:shadow-slate-950/40' : 'border-gray-200 hover:border-blue-200 hover:shadow-sm dark:border-slate-700 dark:hover:border-blue-500/40'">

                <div class="flex cursor-pointer items-start gap-3 p-3"
                     @click="store.isActive = !store.isActive">
                  <span class="flex size-9 shrink-0 items-center justify-center rounded-lg"
                        :class="storeTotal(store) > 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-slate-500'">
                    <BuildingStorefrontIcon class="size-5"/>
                  </span>

                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span class="text-sm font-semibold text-gray-900 dark:text-slate-100">{{ store.storeName }}</span>
                      <span v-if="store.storeDistrict"
                            class="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                        {{ store.storeDistrict }}
                      </span>
                      <span v-else class="rounded-full bg-gray-50 px-2 py-0.5 text-xs text-gray-400 ring-1 ring-inset ring-gray-200 dark:bg-slate-800 dark:text-slate-500 dark:ring-slate-700">
                        Район не указан
                      </span>
                    </div>

                    <div class="mt-2 flex flex-wrap items-stretch gap-2">
                      <div class="flex min-w-16 flex-col items-center rounded-lg px-2.5 py-1 ring-1 ring-inset"
                           :class="store.regionalCount > 0 ? 'bg-emerald-50 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-500/30' : 'bg-gray-50 ring-gray-200 dark:bg-slate-800 dark:ring-slate-700'">
                        <span class="text-xl font-bold leading-none"
                              :class="store.regionalCount > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-400 dark:text-slate-500'">
                          {{ store.regionalCount }}
                        </span>
                        <span class="mt-1 text-[10px] font-semibold uppercase tracking-wide"
                              :class="store.regionalCount > 0 ? 'text-emerald-700/70 dark:text-emerald-300/70' : 'text-gray-400 dark:text-slate-500'">
                          рег. квота
                        </span>
                      </div>

                      <div class="flex min-w-16 flex-col items-center rounded-lg px-2.5 py-1 ring-1 ring-inset"
                           :class="store.federalCount > 0 ? 'bg-emerald-50 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-500/30' : 'bg-gray-50 ring-gray-200 dark:bg-slate-800 dark:ring-slate-700'">
                        <span class="text-xl font-bold leading-none"
                              :class="store.federalCount > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-400 dark:text-slate-500'">
                          {{ store.federalCount }}
                        </span>
                        <span class="mt-1 text-[10px] font-semibold uppercase tracking-wide"
                              :class="store.federalCount > 0 ? 'text-emerald-700/70 dark:text-emerald-300/70' : 'text-gray-400 dark:text-slate-500'">
                          фед. квота
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="flex shrink-0 items-center gap-1">
                    <button
                        @click.stop="saveFavourite('store', store.storeName)"
                        :aria-label="`Сохранить аптеку «${store.storeName}» в избранное`"
                        :title="`Сохранить аптеку «${store.storeName}» в избранное`"
                        class="flex size-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-amber-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-amber-400">
                      <StarIconSolid v-if="checkFavourite('store', store.storeName)" class="size-4 text-amber-500 dark:text-amber-400"/>
                      <StarIcon v-else class="size-4"/>
                    </button>
                    <button
                        @click.stop="store.isActive = !store.isActive"
                        :aria-expanded="store.isActive"
                        :aria-controls="`store-details-${drugIndex}-${storeIndex}`"
                        :aria-label="`Подробнее об аптеке «${store.storeName}»`"
                        class="flex size-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-300">
                      <ChevronDownIcon class="size-4 transition-transform" :class="{'rotate-180': store.isActive}"/>
                    </button>
                  </div>
                </div>

                <div class="border-t border-gray-100 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <a v-if="store.storeAddress"
                     :href="yandexMapsUrl(store.storeAddress)"
                     target="_blank"
                     rel="noopener noreferrer"
                     :aria-label="`Открыть адрес «${store.storeAddress}» на Яндекс Картах в новой вкладке`"
                     :title="`Открыть на Яндекс Картах: ${store.storeAddress}`"
                     class="group flex items-start gap-2 rounded text-sm font-semibold leading-snug text-blue-700 underline-offset-2 transition hover:text-blue-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 dark:text-blue-300 dark:hover:text-blue-200">
                    <MapPinIcon class="mt-0.5 size-4 shrink-0 text-blue-500 dark:text-blue-400"/>
                    <span>{{ store.storeAddress }}</span>
                    <span class="mt-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200 transition group-hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30 dark:group-hover:bg-blue-500/20">
                      <MapIcon class="size-3.5"/>
                      На карте
                    </span>
                  </a>
                  <p v-else class="flex items-start gap-2 text-sm font-medium leading-snug text-gray-400 dark:text-slate-500">
                    <MapPinIcon class="mt-0.5 size-4 shrink-0"/>
                    <span>Адрес не указан</span>
                  </p>
                </div>

                <div v-show="store.isActive" :id="`store-details-${drugIndex}-${storeIndex}`"
                     class="space-y-2 border-t border-gray-100 bg-gray-50/70 px-3 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                  <div class="rounded-lg bg-white p-2.5 ring-1 ring-inset ring-gray-200 dark:bg-slate-900 dark:ring-slate-700">
                    <p class="mb-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300">Разбивка по льготам</p>
                    <ul v-if="store.quotaDetails && store.quotaDetails.length" class="space-y-1">
                      <li v-for="quota in store.quotaDetails" :key="quota.code"
                          class="flex items-baseline justify-between gap-3 text-xs">
                        <span class="text-gray-600 dark:text-slate-400">{{ quota.name }}</span>
                        <span class="font-semibold text-gray-800 dark:text-slate-200">{{ quota.count }}</span>
                      </li>
                    </ul>
                    <p v-else class="text-xs text-gray-400 dark:text-slate-500">Нет данных</p>
                  </div>

                  <div class="rounded-lg bg-white p-2.5 ring-1 ring-inset ring-gray-200 dark:bg-slate-900 dark:ring-slate-700">
                    <p class="mb-1.5 text-xs font-semibold text-gray-700 dark:text-slate-300">Доп. информация</p>
                    <dl class="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
                      <div class="flex items-center gap-2">
                        <MapPinIcon class="size-4 shrink-0 text-gray-400 dark:text-slate-500"/>
                        <dt class="whitespace-nowrap text-gray-500 dark:text-slate-400">Метро:</dt>
                        <dd v-if="store.storeSubway" class="font-medium text-gray-800 dark:text-slate-200">{{ store.storeSubway }}</dd>
                        <dd v-else class="text-gray-400 dark:text-slate-500">Нет данных</dd>
                      </div>

                      <div class="flex items-center gap-2">
                        <PhoneIcon class="size-4 shrink-0 text-gray-400 dark:text-slate-500"/>
                        <dt class="whitespace-nowrap text-gray-500 dark:text-slate-400">Телефон:</dt>
                        <dd v-if="store.storePhone">
                          <a :href="`tel:${store.storePhone.replace(/[^+\\d]/g, '')}`"
                             class="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200">
                            {{ store.storePhone }}
                          </a>
                        </dd>
                        <dd v-else class="text-gray-400 dark:text-slate-500">Нет данных</dd>
                      </div>

                      <div class="flex items-center gap-2">
                        <CalendarDaysIcon class="size-4 shrink-0 text-gray-400 dark:text-slate-500"/>
                        <dt class="whitespace-nowrap text-gray-500 dark:text-slate-400">Данные на:</dt>
                        <dd v-if="store.actualDate" class="font-medium text-gray-800 dark:text-slate-200">
                          {{ formatDateTime(store.actualDate) }}
                        </dd>
                        <dd v-else class="text-gray-400 dark:text-slate-500">Нет данных</dd>
                      </div>
                    </dl>
                  </div>

                  <div v-if="store.notice"
                       class="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30">
                    <div class="flex items-start gap-2">
                      <ExclamationTriangleIcon class="mt-px size-4 shrink-0"/>
                      <div>
                        <p class="font-semibold">Предупреждение</p>
                        <p class="mt-0.5">{{ store.notice }}</p>
                      </div>
                    </div>
                  </div>
                  <div v-else class="rounded-lg bg-white p-2.5 ring-1 ring-inset ring-gray-200 dark:bg-slate-900 dark:ring-slate-700">
                    <div class="flex items-start gap-2 text-xs">
                      <ExclamationTriangleIcon class="mt-px size-4 shrink-0 text-gray-400 dark:text-slate-500"/>
                      <div>
                        <p class="font-semibold text-gray-500 dark:text-slate-400">Предупреждение</p>
                        <p class="mt-0.5 text-gray-400 dark:text-slate-500">Нет данных</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </template>

    <div v-else
         class="flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
      <span class="flex size-11 items-center justify-center rounded-full bg-blue-50 text-blue-500 dark:bg-blue-500/10 dark:text-blue-300">
        <MagnifyingGlassIcon class="size-5"/>
      </span>
      <p class="mt-3 text-sm font-medium text-gray-700 dark:text-slate-200">Ничего не найдено</p>
      <p class="mt-1 text-xs text-gray-500 dark:text-slate-400">
        {{ props.response.message || 'Попробуйте изменить запрос или сбросить фильтры.' }}
      </p>
    </div>
  </div>

</template>
