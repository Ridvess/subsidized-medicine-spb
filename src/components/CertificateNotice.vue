<script setup>
import {ref} from 'vue'
import {ArrowTopRightOnSquareIcon, ChevronDownIcon, ShieldExclamationIcon} from "@heroicons/vue/24/outline"

const STORAGE_KEY = 'cert-notice-collapsed'

function readCollapsed() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === null ? true : stored === '1'
  } catch (e) {
    return true
  }
}

const collapsed = ref(readCollapsed())

function toggle() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem(STORAGE_KEY, collapsed.value ? '1' : '0')
  } catch (e) {
    // localStorage может быть недоступен (приватный режим) — просто игнорируем
  }
}
</script>

<template>
  <section aria-label="Информация о сертификате безопасности"
           class="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50/70 dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/5">
    <div class="flex gap-3 p-3 sm:p-4">
      <ShieldExclamationIcon aria-hidden="true" class="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"/>

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
          <h2 class="text-sm font-semibold text-amber-900 dark:text-amber-200">Сертификат безопасности НУЦ Минцифры</h2>
          <button
              @click="toggle"
              type="button"
              :aria-expanded="!collapsed"
              aria-controls="cert-notice-details"
              class="inline-flex items-center gap-1 rounded text-xs font-medium text-amber-800 transition hover:text-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-1 dark:text-amber-300 dark:hover:text-amber-100 dark:focus-visible:ring-amber-400 dark:focus-visible:ring-offset-slate-900">
            {{ collapsed ? 'Подробнее' : 'Свернуть' }}
            <ChevronDownIcon aria-hidden="true"
                             class="size-4 transition-transform"
                             :class="collapsed ? '' : 'rotate-180'"/>
          </button>
        </div>

        <p class="mt-1 text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/80">
          С 27 октября портал «Здоровье петербуржца» перешел на использование сертификата безопасности
          Национального удостоверяющего центра (НУЦ) Минцифры России. Если данные не отображаются
          или сайт не работает корректно, воспользуйтесь Яндекс Браузером или установите сертификат
          Минцифры на свое устройство.
        </p>

        <div v-show="!collapsed" id="cert-notice-details" class="mt-2 space-y-2">
          <p class="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/80">
            Сертификат можно установить на компьютер или смартфон — после этого портал будет
            открываться в любом браузере. Это обеспечивает безопасный доступ к государственным
            ресурсам.
          </p>
          <a href="https://www.gosuslugi.ru/crt"
             target="_blank"
             rel="noopener noreferrer"
             class="inline-flex items-center gap-1 text-sm font-medium text-amber-900 underline underline-offset-2 transition hover:text-amber-950 dark:text-amber-200 dark:hover:text-amber-50">
            Инструкция по установке сертификата — gosuslugi.ru/crt
            <ArrowTopRightOnSquareIcon aria-hidden="true" class="size-4 shrink-0"/>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
