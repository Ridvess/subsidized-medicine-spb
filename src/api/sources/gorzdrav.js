import {createStoreRecord, toCount} from '../normalize'

const LABEL = 'Здоровье петербуржца'

// В dev-режиме запрос идёт через прокси dev-сервера (см. vue.config.js),
// который доверяет сертификату НУЦ Минцифры.
const API_BASE = process.env.NODE_ENV === 'development'
  ? '/gorzdrav-api'
  : 'https://gorzdrav.spb.ru'

/**
 * Плоский список квот — тот же блок «Разбивка по льготам», что и у «Госуслуг»,
 * чтобы карточки обоих источников показывали одинаковый набор данных.
 */
function buildQuotaDetails(item) {
  const details = []

  const regional = toCount(item.regionalCount)
  if (regional) details.push({code: 'REG', name: 'Региональная льгота', count: regional})

  const federal = toCount(item.federalCount)
  if (federal) details.push({code: 'FED', name: 'Федеральная льгота', count: federal})

  return details
}

export default {
  id: 'gorzdrav',
  label: LABEL,
  shortLabel: 'Горздрав',
  description: 'Портал «Здоровье петербуржца» (gorzdrav.spb.ru)',

  /**
   * @param {{query: string, district?: string, store?: string}} params
   * @returns {Promise<{success: boolean, result: Array, message?: string}>}
   */
  async search({query, district = '', store = ''}) {
    const params = new URLSearchParams({
      nom: query,
      isLgot: 'true',
      district,
      drugStore: store,
    })

    const response = await fetch(`${API_BASE}/_api/api/v2/medication/pharmacies/search?${params.toString()}`)
    if (!response.ok) {
      throw new Error(`Источник «${LABEL}» вернул ошибку HTTP ${response.status}`)
    }

    const data = await response.json()
    const list = Array.isArray(data?.result) ? data.result : []

    return {
      success: true,
      result: list.map(item => createStoreRecord({
        ...item,
        quotaDetails: buildQuotaDetails(item),
      })),
      message: list.length ? '' : 'По вашему запросу ничего не найдено',
    }
  },
}
