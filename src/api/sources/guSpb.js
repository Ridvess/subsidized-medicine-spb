import {createStoreRecord, extractPhone, normalizeDistrict, splitAddress, toCount} from '../normalize'

const LABEL = 'Госуслуги Санкт-Петербурга'

// В dev-режиме запрос идёт через прокси dev-сервера (см. vue.config.js),
// который доверяет сертификату НУЦ Минцифры и подменяет Referer.
// Прямой браузерный запрос к eservice.gu.spb.ru невозможен: нет CORS-заголовков.
const API_URL = process.env.NODE_ENV === 'development'
  ? '/gu-spb-api'
  : 'https://eservice.gu.spb.ru/portalFront/proxy/async'

let dictPromise = null

async function requestJson(searchParams) {
  const response = await fetch(`${API_URL}?${searchParams.toString()}`, {
    headers: {Accept: 'application/json'},
  })

  if (!response.ok) {
    throw new Error(`Источник «${LABEL}» вернул ошибку HTTP ${response.status}`)
  }

  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch (e) {
    throw new Error(`Источник «${LABEL}» вернул ответ не в формате JSON`)
  }
}

/** Справочник льгот: нужен, чтобы разделить квоты на федеральные и региональные. */
function loadDict() {
  if (!dictPromise) {
    const params = new URLSearchParams({
      operation: 'getMedicament',
      api: 'v2',
      filter: '',
      dict: 'true',
    })

    dictPromise = requestJson(params)
      .then(data => (Array.isArray(data?.model) ? data.model : []))
      .catch(() => {
        dictPromise = null
        return []
      })
  }

  return dictPromise
}

function summarizeQuotas(rawCounts, dictByName) {
  let regional = 0
  let federal = 0
  const details = []

  for (const [code, value] of Object.entries(rawCounts || {})) {
    const count = toCount(value)
    if (!count) continue

    const dictItem = dictByName.get(code)
    const lgotType = dictItem?.lgotType || ''

    if (lgotType.startsWith('Федеральная')) {
      federal += count
    } else {
      regional += count
    }

    details.push({
      code,
      name: dictItem?.fullName || code,
      count,
    })
  }

  return {regional, federal, details}
}

export default {
  id: 'guSpb',
  label: LABEL,
  shortLabel: 'Госуслуги',
  description: 'Портал госуслуг Санкт-Петербурга (eservice.gu.spb.ru)',

  /**
   * @param {{query: string, district?: string, store?: string}} params
   * @returns {Promise<{success: boolean, result: Array, message?: string}>}
   */
  async search({query, district = '', store = ''}) {
    const params = new URLSearchParams({
      operation: 'getMedicament',
      api: 'v2',
      filter: query,
    })
    if (store) params.set('place', store)

    const [data, dict] = await Promise.all([requestJson(params), loadDict()])

    if (data?.status && data.status !== 'SUCCESS') {
      if (data.status === 'IVALIDFORM') {
        return {success: true, result: [], message: data.errors || 'По вашему запросу ничего не найдено'}
      }
      throw new Error(`Источник «${LABEL}»: ${data.errors || data.status}`)
    }

    const dictByName = new Map(dict.map(item => [item.name, item]))
    const districtKey = normalizeDistrict(district)
    const result = []

    for (const drug of data?.model?.result ?? []) {
      for (const districtBlock of drug.districts ?? []) {
        if (districtKey && normalizeDistrict(districtBlock.name) !== districtKey) continue

        for (const apothecary of districtBlock.apothecaries ?? []) {
          const {address, notice} = splitAddress(apothecary.address)
          const quotas = summarizeQuotas(apothecary.a, dictByName)

          result.push(createStoreRecord({
            drugName: drug.name,
            storeName: apothecary.name,
            storeAddress: address,
            storeDistrict: districtBlock.name,
            storePhone: extractPhone(notice),
            actualDate: apothecary.date,
            regionalCount: quotas.regional,
            federalCount: quotas.federal,
            notice,
            quotaDetails: quotas.details,
          }))
        }
      }
    }

    return {
      success: true,
      result,
      message: result.length ? '' : 'По вашему запросу ничего не найдено',
    }
  },
}
