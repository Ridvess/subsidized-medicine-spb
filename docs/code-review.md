# Код-ревью проекта

Дата проверки: 25.10.2026.

Что проверялось:

- `npm run lint` — ошибок нет (но см. замечание в конце: линтер не ловит большинство проблем ниже).
- `npm run build` — сборка проходит, ~25 с.
- API `gorzdrav.spb.ru` — отвечает `200`, CORS разрешён (`Access-Control-Allow-Origin` отражает `Origin`),
  `result` — массив записей. Пример полей: `storeName`, `storeAddress`, `storeDistrict`,
  `drugName`, `regionalCount`, `federalCount`, `storeSubway`.

Ниже проблемы сгруппированы по приоритету: **P1** — ломает поведение,
**P2** — ошибки/недоделки, **P3** — качество кода и гигиена.

---

## P1 — ломает поведение

### 1. Ключи вложенного `v-for` всегда `undefined`

`src/components/MedicineTable.vue:64`

```html
<!-- было -->
<div v-for="(store, itemIndex, index) in value.storeList" :key="index">
```

У массива второй аргумент — это индекс, а третий — `undefined`. В итоге у всех
аптек ключ `undefined`: Vue ругается на дубли ключей и может неправильно
переиспользовать DOM при обновлении списка (раскрытие/сворачивание, новый поиск).

```html
<!-- стало -->
<div
  v-for="(store, storeIndex) in value.storeList"
  :key="`${store.storeName}-${store.storeAddress}-${storeIndex}`"
>
```

Заодно внешний цикл (`MedicineTable.vue:44`) стоит ключевать по названию, а не по индексу:

```html
<!-- было -->
<div v-for="(value, key, index) in newData.result" :key="index">
<!-- стало -->
<div v-for="(value, drugName) in newData.result" :key="drugName">
```

### 2. Результаты поиска пропадают после переключения вкладок

`src/components/MedicineTable.vue:35`

```js
watch(() => props.response, (response) => prepareData(response))
```

`MedicineTable` уничтожается и создаётся заново из-за `v-if="tab === 'search'"`
в `SearchMedicine.vue`. При возврате на вкладку `result.response` в родителе уже
заполнен, но `watch` без `immediate` не срабатывает на монтировании — таблица
пустая, хотя данные есть.

Быстрое исправление:

```js
watch(() => props.response, prepareData, { immediate: true })
```

Правильнее — заменить ручной `newData` + `watch` на `computed` (см. п. 6).

### 3. `checkFavourite` ищет подстроку в JSON-строке

`src/utils/useSaveFavourite.js:22`

```js
let savedData = localStorage.getItem(code)
return savedData ? savedData.includes(data) : false
```

Если сохранено `["Аспирин Кардио"]`, то `checkFavourite('drug', 'Аспирин')`
вернёт `true` — звездочка загорится у другого лекарства. Плюс `JSON.parse`
без `try/catch` падает на битом localStorage.

```js
function readList(code) {
  try {
    const value = JSON.parse(localStorage.getItem(code) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function saveFavourite(code, data) {
  const list = readList(code)
  const next = list.includes(data)
    ? list.filter(item => item !== data)
    : [...list, data]
  localStorage.setItem(code, JSON.stringify(next))
}

export function checkFavourite(code, data) {
  return readList(code).includes(data)
}
```

Дополнительно: аптеки сохраняются только по `storeName`. Если название
повторяется у разных адресов, избранное «склеится». Надёжнее ключ
`storeName + storeAddress` (в ответе API нет `storeId`).

### 4. Новые Tailwind-классы не попадают в сборку

В проекте **нет** `postcss.config.js` и `tailwind.config.*`, а `src/style.css` —
уже скомпилированный CSS Tailwind 4 (в нём лежат `@layer theme/base/utilities`).
То есть Tailwind сейчас не запускается при сборке: добавляете `bg-red-100` в
шаблон — стиля не будет, пока класс вручную не появится в `style.css`.

Вариант «настроить как надо»:

```js
// postcss.config.js
module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```

```css
/* src/style.css — заменить содержимое */
@import "tailwindcss";
```

Затем `npm run build` и проверить, что классы из шаблонов появились в
`dist/css/*.css`. После этого `tailwindcss`, `postcss` и `@tailwindcss/postcss`
перенести из `dependencies` в `devDependencies`.

Альтернатива, если настройка не нужна: использовать только те классы, которые
уже есть в `style.css`, а новое оформление писать обычным CSS.

---

## P2 — ошибки и недоделки

### 5. Параметры URL не кодируются

`src/utils/getMedicineURL.js:2`

```js
return `https://gorzdrav.spb.ru/_api/api/v2/medication/pharmacies/search?nom=${medicine}&isLgot=true&district=${district}&drugStore=${store}`
```

Название с `+`, `&`, `#`, `%` ломает запрос (`+` в query вообще означает пробел).
Например, «Аспирин + C» уйдёт как «Аспирин   C».

```js
export function getMedicineURL(medicine = '', store = '', district = '') {
  const params = new URLSearchParams({
    nom: medicine,
    isLgot: 'true',
    district,
    drugStore: store,
  })
  return `https://gorzdrav.spb.ru/_api/api/v2/medication/pharmacies/search?${params}`
}
```

### 6. `undefined` в параметре `district`

`src/components/FavouriteTableMenu.vue:24`

```js
getMedicineURL(medicine.value, store.value, district.value.name)
```

Пока район не выбран (`district === ''`), в URL уходит `district=undefined`;
если `v-select` очистит значение в `null` — будет `TypeError`.

```js
getMedicineURL(medicine.value, store.value, district.value?.name ?? '')
```

### 7. Нет обработки ошибок и состояния загрузки

`src/components/SearchMedicine.vue:15-20` и `src/components/FavouriteTable.vue:10-15`

```js
const resp = await (await fetch(url)).json()
```

Нет `try/catch`, проверки `resp.ok`, индикатора загрузки и сообщения об ошибке.
При сбое сети/CORS пользователь видит пустоту или старые результаты, в консоли —
unhandled rejection.

```js
const loading = ref(false)
const error = ref(null)

async function getMedicine() {
  loading.value = true
  error.value = null
  try {
    const resp = await fetch(getMedicineURL(medicine.value, '', ''))
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    result.response = await resp.json()
  } catch (e) {
    error.value = 'Не удалось загрузить данные'
    result.response = {}
  } finally {
    loading.value = false
  }
}
```

В шаблоне: `v-if="loading"` — «Загрузка…», `v-if="error"` — сообщение.

### 8. Фильтры не подключены к поиску

`src/components/MedicineTableFilter.vue`

- `emit('searchMedicine')` объявлен, но нигде не вызывается;
- `<v-select>` района и поле аптеки без `v-model`;
- кнопка «Сбросить» без обработчика;
- объект `search` создан, но не используется.

Итог: панель фильтров — декорация, `SearchMedicine` всегда ищет без района/аптеки.
Минимальная схема:

```js
// MedicineTableFilter.vue
const emit = defineEmits(['search'])
const search = reactive({ district: null, store: '' })

function apply() {
  emit('search', {
    district: search.district?.name ?? '',
    store: search.store,
  })
}
function reset() {
  search.district = null
  search.store = ''
}
```

```html
<v-select v-model="search.district" :options="districtList" label="name" />
<input v-model="search.store" />
<button @click="apply">Применить</button>
<button @click="reset">Сбросить</button>
```

В родителе — принять объект, сохранить и вызвать поиск с новыми параметрами.

### 9. Несуществующие Tailwind-классы (молча игнорируются)

| Файл:строка | Сейчас | Нужно |
| --- | --- | --- |
| `SearchMedicine.vue:38` | `bg-gray-20` | `bg-gray-50` |
| `SearchMedicine.vue:39,40` | `w-md` | убрать (уже есть `flex-1`) |
| `SearchMedicine.vue:50` | `disabled:bg-grey-30` | `disabled:bg-gray-300` |
| `MedicineTable.vue:53,59,93` | `text-white-500` | `text-white` |
| `MedicineTable.vue:63,75` | `bg-gray` | `bg-gray-100` |
| `MedicineTableFilter.vue:20` | `h-200px` | `h-[200px]` |
| `FavouriteTableMenu.vue:37` | `h-200px` | `h-[200px]` |
| `FavouriteTableMenu.vue:46` | `disabled:bg-grey-30` | `disabled:bg-gray-300` |

Там же конфликтующие классы: `rounded-md` + `rounded-xl`, `mx-10` + `mx-auto`,
`border` + `border-gray-300` — оставить по одному.

Плюс `SearchMedicine.vue` оборачивает `MedicineTable` в `w-5/6`, а у самой
таблицы тоже `w-5/6` — получается 5/6 от 5/6 (визуально уже). Убрать один
контейнер.

### 10. Проблемы в `public/index.html`

```html
<html lang="">                                   <!-- пустой язык -->
<link rel="icon" href="">                        <!-- пустой favicon -->
<script src="https://cdnjs.cloudflare.com/.../all.min.css"></script>
```

CSS подключён через `<script>` — браузер попытается выполнить его как JS и
выдаст ошибку MIME; Font Awesome при этом не загрузится. При этом в проекте он
не используется (иконки — `@heroicons/vue`).

```html
<html lang="ru">
<link rel="icon" href="<%= BASE_URL %>favicon.ico">
<!-- Font Awesome удалить; если нужен — подключить как stylesheet: -->
<!-- <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"> -->
```

### 11. Лишний импорт из dev-зависимости

`src/utils/useSaveFavourite.js:1`

```js
import {isNotEmptyTextNode} from "eslint-plugin-vue/lib/utils/indent-utils";
```

Не используется. Тянет внутренний модуль линтера в бандл; при установке без
dev-зависимостей сборка упадёт. Удалить строку.

### 12. `options` для `v-select` может быть `null`

`src/components/FavouriteTableMenu.vue:15-21`

```js
JSON.parse(localStorage.getItem('store'))
```

Если избранного ещё нет — вернётся `null`, если данные битые — исключение.
Безопасное чтение:

```js
function readList(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? []
  } catch {
    return []
  }
}
```

### 13. Неверное условие `:disabled`

`src/components/FavouriteTableMenu.vue:46`

```html
:disabled="medicine === '' && medicine.length < 3"
```

Логика через `&&` пропускает значения короче 3 символов, если это не пустая
строка. Для выбора из списка достаточно:

```html
:disabled="!medicine"
```

Если поле когда-нибудь станет текстовым: `:disabled="!medicine || medicine.length < 3"`.

### 14. Мутация пропса в `prepareData`

`src/components/MedicineTable.vue:18`

```js
entry.isActive = false
```

`prepareData` меняет объекты из `props.response` и дописывает в них `isActive`.
Мутировать пропсы — антипаттерн, состояние UI смешивается с данными API.
Копировать записи:

```js
for (const entry of data?.result ?? []) {
  const drug = newData.result[entry.drugName] ??= {
    drugName: entry.drugName,
    isActive: false,
    storeList: [],
  }
  drug.storeList.push({ ...entry, isActive: false })
}
```

И заодно заменить `for...in` (по массиву) на `for...of`.

### 15. Гонка запросов

Если пользователь быстро нажмёт «Поиск» несколько раз, ответы могут прийти
не по порядку и перезаписать более новый результат старым. Простое решение:

```js
let requestId = 0

async function getMedicine() {
  const id = ++requestId
  // ... fetch ...
  const data = await resp.json()
  if (id !== requestId) return
  result.response = data
}
```

### 16. `this.$forceUpdate()` для звездочек

`src/components/MedicineTable.vue:50,89`

```html
@click="saveFavourite('drug', value.drugName); this.$forceUpdate()"
```

Работает только потому, что `this` в шаблоне — публичный инстанс; внутри
`<script setup>` `this` нет. Логика императивная, `localStorage` читается при
каждом рендере (по разу на каждую звезду).

Лучше вынести избранное в реактивный модуль:

```js
// src/utils/useFavourites.js
import { reactive } from 'vue'

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? [] } catch { return [] }
}

export const favourites = reactive({
  drug: read('drug'),
  store: read('store'),
})

export function isFavourite(key, value) {
  return favourites[key].includes(value)
}

export function toggleFavourite(key, value) {
  const list = favourites[key]
  const i = list.indexOf(value)
  if (i === -1) list.push(value)
  else list.splice(i, 1)
  localStorage.setItem(key, JSON.stringify(list))
}
```

В шаблоне: `@click="toggleFavourite('drug', value.drugName)"` и
`:class="{ 'text-yellow-500': isFavourite('drug', value.drugName) }"`.
`$forceUpdate` больше не нужен.

### 17. `public/index.html` и заголовки

Мелочи, но стоит поправить вместе с п. 10:

- нет `<meta name="description">`;
- `favicon.ico` лежит в `public`, но не подключён.

---

## P3 — качество кода и гигиена

### 18. Мёртвый код

- `MedicineTable.vue:4` — `PlusIcon` импортирован и не используется.
- `MedicineTable.vue:10,13,37-38` — `newInstance` + `onMounted` ни на что не влияют.
- `MedicineTableFilter.vue` — `search` и `emit` не используются (до п. 8).
- `SearchMedicine.vue:24` — `console.log`.
- `SearchMedicine.vue:74-77` — неиспользуемый `.background-image` + TODO.
- `FavouriteTable.vue:11` — `let response = {}` и лишняя переменная.

### 19. Импорты макросов

`defineProps`/`defineEmits` импортируются из `vue` (`MedicineTable.vue:2`,
`MedicineTableFilter.vue:2`, `FavouriteTableMenu.vue:2`). Это макросы
компилятора, импорт не нужен — убрать из импортов, оставить только
`onMounted`, `reactive`, `ref`, `watch`.

### 20. `App.vue` подключает CSS через `<style src>`

```html
<style src="./style.css"></style>
```

Работает, но стандартнее импортировать глобальные стили в `main.js`:
`import './style.css'`.

### 21. Нет отправки поиска по Enter

`SearchMedicine.vue:47` — добавить:

```html
<input ... @keyup.enter="medicine.length >= 3 && searchMedicine()">
```

### 22. Доступность

- Кнопки только с иконками (звезда, шеврон) без `aria-label`;
  добавить `aria-label="Добавить в избранное"` и `aria-pressed`.
- `<label>` в `FavouriteTableMenu` не связаны с полями (нет `for`/`id`) —
  использовать `inputId` у `v-select` или обернуть поле в `<label>`.
- У поля поиска нет подписи — добавить `aria-label` или визуальный `<label>`.

### 23. Списки избранного читаются один раз

`FavouriteTableMenu.vue:7-8` — `favouriteStoreList`/`favouriteDrugList`
считаются при создании компонента. Сейчас вкладка пересоздаётся, поэтому
данные обновляются, но если включат `keep-alive`, списки останутся старыми.
Сделать `computed` от реактивного избранного (п. 16).

### 24. URL передаётся через событие

`FavouriteTable.vue:19` — дочерний компонент отдаёт готовый URL, родитель его
просто фетчит. Лучше передавать объект параметров (`{ medicine, store, district }`),
а URL собирать в одном месте. Так проще менять эндпоинт и добавлять фильтры.

### 25. `package.json`

- `vite` и `@vitejs/plugin-vue` не используются (сборка — Vue CLI) — удалить.
- `vue-select` закреплён как `^4.0.0-beta.6` — beta-версия, обновление может
  сломать разметку; закрепить точную версию `4.0.0-beta.6` или проверить актуальную.
- `tailwindcss`, `postcss`, `@tailwindcss/postcss` — инструменты сборки;
  после настройки Tailwind (п. 4) перенести в `devDependencies`.
- `caniuse-lite` устарел на 22 месяца — `npx update-browserslist-db@latest`.

### 26. Дублирующийся и сломанный CI

- `.github/workflows/vueWorkflow` — без расширения `.yml`/`.yaml`, GitHub Actions
  его не читает. Плюс опечатка в username: `Riudvess` вместо `Ridvess`.
- `.github/workflows/build.yml` — дубль той же логики.
- `actions/checkout@v2` устарел — обновить до `@v4`.
- Оставить один workflow, убрать второй файл.

### 27. Нет тестов и проверки типов

Тестов нет, TypeScript нет. Для проекта такого размера минимум — unit-тесты
на `useSaveFavourite`, `getMedicineURL` и `MedicineTable` (группировка данных).

### 28. API жёстко зашит

`getMedicineURL.js` — URL портала и версия `v2` в коде. Вынести в константу
(например, `src/utils/api.js`), чтобы менять в одном месте.

### 29. Названия районов не проверены на соответствие API

`getDistrictList.js` — захардкоженный список. Фильтр по району (когда его
подключат) должен отправлять те же строки, что API возвращает в
`storeDistrict`, иначе результат будет пустым. Стоит сверить список с ответом
API или получать районы из данных.

### 30. README

`README.md` — «основаный» → «основанный». Мелочь, но бросается в глаза.

---

## Почему `npm run lint` ничего не нашёл

В `package.json` отключено правило `no-unused-vars`, а шаблоны с `this`,
невалидными классами и `undefined`-ключами ESLint не проверяет. Линтер здесь
не заменяет ревью.

---

## План исправлений

1. **P1 (1–2 часа):** ключи `v-for`, `watch` с `immediate`, переписать
   `useSaveFavourite`, настроить PostCSS/Tailwind.
2. **P2 (день):** кодирование URL, обработка ошибок и загрузка, подключить
   фильтры, поправить `index.html` и невалидные классы, вынести избранное в
   реактивный модуль.
3. **P3 (постепенно):** мёртвый код, доступность, CI, тесты, чистка
   `package.json`.
