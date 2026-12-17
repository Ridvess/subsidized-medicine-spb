/**
 * Единый формат записи об аптеке для всех источников данных.
 *
 * Любой адаптер из `src/api/sources/*` обязан возвращать массив таких записей,
 * чтобы `MedicineTable` не знал, из какого API пришли данные.
 */

export function toCount(value) {
  const count = Number(value)
  return Number.isFinite(count) && count > 0 ? count : 0
}

/**
 * Приводит дату к ISO-подобному виду `YYYY-MM-DDTHH:mm:ss`.
 * Поддерживает форматы gorzdrav (`2026-11-15T13:26:22`) и
 * «Госуслуг СПб» (`15.11.2026 14:34:24`).
 */
export function toIsoDate(value) {
  const text = String(value || '').trim()
  if (!text) return ''

  const ru = text.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/)
  if (!ru) return text

  const [, day, month, year, hours = '00', minutes = '00', seconds = '00'] = ru
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
}

export function formatDateTime(value) {
  const text = String(value || '').trim()
  if (!text) return ''

  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return text

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

/** Разделяет адрес и примечание: в API «Госуслуг» они склеены через `*`. */
export function splitAddress(rawAddress) {
  const [address = '', notice = ''] = String(rawAddress || '').split('*')
  return {address: address.trim(), notice: notice.trim()}
}

/** Достаёт телефон из текста примечания («…уточнить по телефону 8125706244»). */
export function extractPhone(text) {
  const match = String(text || '').match(/(?:\+7|8|7)?[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/)
  return match ? match[0].trim() : ''
}

/**
 * Названия районов в источниках отличаются суффиксом «район»,
 * поэтому сравнение идёт по нормализованному значению.
 */
export function normalizeDistrict(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s*район\s*$/, '')
    .trim()
}

/** Гарантирует одинаковый набор полей у каждой записи. */
export function createStoreRecord(data = {}) {
  return {
    drugName: String(data.drugName || '').trim(),
    storeName: String(data.storeName || '').trim(),
    storeAddress: String(data.storeAddress || '').replace(/^[,\s]+/, '').trim(),
    storeDistrict: String(data.storeDistrict || '').trim(),
    storeSubway: String(data.storeSubway || '').trim(),
    storePhone: String(data.storePhone || '').trim(),
    storeWorkingTime: String(data.storeWorkingTime || '').trim(),
    actualDate: toIsoDate(data.actualDate),
    regionalCount: toCount(data.regionalCount),
    federalCount: toCount(data.federalCount),
    notice: String(data.notice || '').trim(),
    quotaDetails: Array.isArray(data.quotaDetails) ? data.quotaDetails : [],
  }
}
