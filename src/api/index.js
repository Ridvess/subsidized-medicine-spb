import gorzdravSource from './sources/gorzdrav'
import guSpbSource from './sources/guSpb'

/**
 * Все источники данных обязаны реализовывать один интерфейс:
 *
 *   id, label, shortLabel, description
 *   search({query, district, store}) -> Promise<{success, result, message?}>
 *
 * `result` — плоский массив записей единого формата (см. normalize.js).
 */
export const SOURCES = [gorzdravSource, guSpbSource]

export const DEFAULT_SOURCE = gorzdravSource.id

export function getSource(id) {
  return SOURCES.find(source => source.id === id) || gorzdravSource
}

export function searchMedicine({source = DEFAULT_SOURCE, query, district = '', store = ''}) {
  return getSource(source).search({query, district, store})
}
