# Документация для фронтенд-разработчика

Проект: **pharmacies-check** (он же `subsidized-medicine-spb`).
Поиск льготных лекарств в аптеках Санкт-Петербурга по данным портала
[«Здоровье Петербуржца»](https://gorzdrav.spb.ru).

---

## 1. Что это за проект

SPA на Vue 3. Собственного бэкенда нет: браузер ходит напрямую в публичный API
портала `gorzdrav.spb.ru`, а список избранного хранится в `localStorage`.

Пользовательские сценарии:

1. Ввести название лекарства (от 3 символов) и найти аптеки, где оно есть по льготе.
2. Посмотреть квоты (региональная / федеральная) и ближайшее метро по каждой аптеке.
3. Развернуть/свернуть список аптек по лекарству.
4. Добавить лекарство или аптеку в избранное (звездочка).
5. Переключиться на вкладку «Сохраненные лекарства» и искать по избранным аптекам/лекарствам.

---

## 2. Стек

| Что | Версия / детали |
| --- | --- |
| Vue | `^3.2.13` — Composition API, все компоненты на `<script setup>`; `App.vue` — Options API |
| Сборка | Vue CLI 5 (`@vue/cli-service`, webpack) |
| Стили | Tailwind CSS 4 (`@tailwindcss/postcss`) |
| Выпадающие списки | `vue-select` 4 beta, глобально зарегистрирован как `<v-select>` |
| Иконки | `@heroicons/vue` (StarIcon, ChevronDownIcon, PlusIcon) |
| Линтер | ESLint 7 + `eslint-plugin-vue` (`plugin:vue/vue3-essential`) |
| HTTP | нативный `fetch` |
| Хранилище | `localStorage` |

> В `devDependencies` также лежат `vite` и `@vitejs/plugin-vue`, но скрипты
> используют `vue-cli-service`, поэтому Vite фактически не задействован.

---

## 3. Запуск и сборка

Требуется Node.js (LTS) и npm.

```bash
npm install       # установка зависимостей
npm run serve     # dev-сервер, по умолчанию http://localhost:8080
npm run build     # production-сборка в dist/
npm run lint      # проверка кода ESLint
```

Особенности конфигурации:

- `vue.config.js`: `publicPath: ""` — сборка рассчитана на размещение в подпапке
  (GitHub Pages project page).
- `vue.config.js`: dev-прокси `/gorzdrav-api` → `https://gorzdrav.spb.ru` с
  корневым сертификатом НУЦ из `certs/`. Благодаря этому поиск работает в
  любом браузере без установки сертификата (см. раздел 8). Каталог `certs/`
  должен присутствовать, иначе dev-сервер не стартует.
- Алиас `@` → `src` настроен в `jsconfig.json` (и поддерживается Vue CLI).
- Деплой автоматический: `.github/workflows/build.yml` на каждый `push`
  собирает проект через `xRealNeon/VuePagesAction` и публикует в `gh-pages`.
  В production-сборке прокси нет: запросы идут напрямую на портал.

---

## 4. Структура проекта

```
pharmacies-check/
├─ public/
│  └─ index.html              # HTML-шаблон Vue CLI
├─ src/
│  ├─ main.js                 # точка входа, регистрация v-select
│  ├─ App.vue                 # корневой компонент
│  ├─ style.css               # стили Tailwind (уже скомпилированы)
│  ├─ assets/                 # статические ресурсы (пусто)
│  ├─ components/
│  │  ├─ MainHeader.vue
│  │  ├─ ThemeToggle.vue        # переключатель светлой/тёмной темы
│  │  ├─ CertificateNotice.vue  # информационное сообщение о сертификате НУЦ
│  │  ├─ SourceSelect.vue       # выбор источника данных
│  │  ├─ LoadingSpinner.vue     # индикатор загрузки данных
│  │  ├─ SearchMedicine.vue
│  │  ├─ MedicineTable.vue
│  │  ├─ MedicineTableFilter.vue
│  │  ├─ FavouriteTable.vue
│  │  └─ FavouriteTableMenu.vue
│  ├─ api/
│  │  ├─ index.js             # реестр источников + searchMedicine()
│  │  ├─ normalize.js         # единый формат записи, даты, телефоны, районы
│  │  └─ sources/
│  │     ├─ gorzdrav.js       # адаптер gorzdrav.spb.ru
│  │     └─ guSpb.js          # адаптер eservice.gu.spb.ru
│  └─ utils/
│     ├─ getDistrictList.js   # справочник районов СПб и ЛО
│     ├─ useSaveFavourite.js  # избранное в localStorage
│     └─ useTheme.js          # тема в localStorage + класс .dark на <html>
├─ vue.config.js              # publicPath + dev-прокси к обоим API (см. раздел 8)
├─ certs/
│  └─ russian-trusted-root-ca.pem  # корневой сертификат НУЦ Минцифры (публичный)
├─ jsconfig.json
├─ babel.config.js
├─ package.json
└─ docs/frontend.md           # этот файл
```

---

## 5. Поток данных

```
Поиск:
  SourceSelect (выбор источника, хранится в localStorage 'data-source')
    -> SearchMedicine (поле ввода, >= 3 символов)
    -> searchMedicine({ source, query, district, store })   // src/api/index.js
    -> getSource(source).search(...)                        // src/api/sources/*
    -> { success, result, message }
    -> result.response
    -> MedicineTable (группировка по drugName, раскрытие аптек)

Избранное:
  MedicineTable (звездочка)
    -> saveFavourite('drug' | 'store', значение) -> localStorage
  FavouriteTableMenu
    -> читает localStorage ('drug', 'store') + getDistrictList()
    -> emit('searchMedicine', { query, district, store })
    -> FavouriteTable -> searchMedicine({ source, ... }) -> MedicineTable
```

Состояние полностью локальное: Vuex/Pinia, роутера и тестов в проекте нет.

---

## 6. Компоненты

### `App.vue`

Корневой компонент. Подключен в `main.js` (`createApp(App)`). Рендерит
`MainHeader` + `SearchMedicine`. Подключает `src/style.css` как глобальные стили.

### `MainHeader.vue`

Компактная липкая шапка (`sticky top-0`, белый/тёмный фон + `backdrop-blur`):
тонкая градиентная полоса, иконка с градиентом, заголовок «Льготные лекарства
СПБ», подзаголовок со ссылкой на источник и переключатель темы `ThemeToggle`.
Контент выровнен по общему контейнеру `max-w-3xl`. Пропсов нет.

### `ThemeToggle.vue`

Переключатель светлой и тёмной темы в шапке. Две кнопки (солнце/луна) с
`aria-pressed` и `title`; активная кнопка подсвечивается.

- Состояние темы хранится в `localStorage['theme']` (`'light'` / `'dark'`).
- `src/utils/useTheme.js` синхронизирует реактивное состояние с классом `.dark`
  на `<html>` и сохраняет выбор.
- Если сохранённого значения нет, тема берётся из системной настройки
  `prefers-color-scheme`.
- Начальный класс выставляется inline-скриптом в `public/index.html` до
  загрузки Vue, поэтому при перезагрузке нет вспышки светлой темы.
- Тёмные стили — это Tailwind-вариант `dark:`, включённый через
  `@custom-variant dark` в `src/style.css` (см. раздел 10).

### `CertificateNotice.vue`

Информационная плашка о переходе портала на сертификат НУЦ Минцифры:
заголовок, краткий текст с рекомендацией воспользоваться Яндекс Браузером
или установить сертификат, если данные не отображаются или сайт работает
некорректно, ссылка на `https://www.gosuslugi.ru/crt` и переключатель
«Свернуть/Подробнее» (`aria-expanded`, `aria-controls`). По умолчанию плашка
свёрнута; состояние хранится в `localStorage` (`cert-notice-collapsed`),
ошибки доступа к хранилищу игнорируются. Рендерится над вкладками в
`SearchMedicine.vue`.

### `SourceSelect.vue`

Segmented-переключатель источника данных в едином стиле с вкладками
«Поиск лекарств» / «Сохранённые» (та же ширина `max-w-lg`, сетка из двух
колонок, одинаковые отступы и активные состояния). Рендерит кнопки по списку
`SOURCES` из `src/api/index.js`. Пропс `modelValue` (id источника), эмит
`update:modelValue`. Над переключателем — подпись «Источник данных». На узких
экранах показывает короткие названия (`shortLabel`), на широких — полные
(`label`); `aria-pressed` и `title` с описанием источника.

### `LoadingSpinner.vue`

Индикатор загрузки данных: крутящаяся иконка в круге, заголовок (`label`,
пропс со значением по умолчанию «Загружаем данные…») и подсказка «Это может
занять несколько секунд». Контейнер с `role="status"` и `aria-live="polite"`.
Используется в `SearchMedicine.vue` и `FavouriteTable.vue` вместо текста
«Загрузка…».

### `SearchMedicine.vue`

Главный экран и основная логика поиска.

Состояние:

| Переменная | Тип | Назначение |
| --- | --- | --- |
| `medicine` | `ref('')` | текст поискового запроса |
| `showFilters` | `ref(false)` | показывать ли панель фильтров |
| `tab` | `ref('search')` | активная вкладка: `'search'` / `'favourite'` |
| `source` | `ref(readSource())` | id источника данных (из `localStorage`) |
| `loading` | `ref(false)` | индикатор загрузки |
| `error` | `ref('')` | текст ошибки запроса |
| `filters` | `reactive({ district, store })` | активные фильтры |
| `result` | `reactive({ response: {} })` | ответ API для `MedicineTable` |
| `sourceInfo` | `computed` | объект источника (`getSource(source)`) |
| `savedCount` | `computed` | число сохранённых лекарств (бейдж на вкладке) |
| `filterCount` | `computed` | число активных фильтров |

Функции:

- `readSource()` — читает `localStorage['data-source']`, проверяет, что такой
  источник есть в `SOURCES`, иначе возвращает `DEFAULT_SOURCE`.
- `getMedicine()` — вызывает `searchMedicine({ source, query, district, store })`,
  защищается от гонки запросов (`requestId`) и кладёт ответ в `result.response`.
- `changeSource(value)` — переключает источник, сохраняет выбор в `localStorage`,
  сбрасывает текущий результат и повторяет поиск, если запрос длиннее 3 символов.
- `searchMedicine()` — запускает поиск, если введено не меньше 3 символов.
- `applyFilters(payload)` / `resetFilters()` — принимают фильтры из
  `MedicineTableFilter`, сбрасывают их и повторяют поиск.

Шаблон: контейнер `max-w-3xl`, `CertificateNotice`, общий блок управления
`max-w-lg` с `SourceSelect` и segmented-вкладками «Поиск лекарств» /
«Сохранённые» (с бейджем количества) одинаковой ширины и оформления, поле
ввода, кнопки «Поиск» и «Фильтры», панель `MedicineTableFilter` при открытых
фильтрах, состояния загрузки (`LoadingSpinner`) / ошибки и `MedicineTable`
с ответом. На вкладке избранного рендерится `FavouriteTable` (с текущим
источником).

### `MedicineTable.vue`

Отображение результатов поиска и избранного. Карточки одинаковые для всех
источников: адаптеры уже привели данные к одному формату, поэтому вид не
зависит от того, что пришло — `gorzdrav` или `guSpb`. Оформление поддерживает
светлую и тёмную тему (`dark:`-варианты у всех поверхностей и текста).

- Пропс: `response` (`Object`) — ответ API в едином формате
  `{ success, result, message? }`.
- `prepareData()` (вызывается из `watch` на `props.response` с
  `immediate: true`) группирует записи из `response.result` по `drugName`
  в объект `{ [drugName]: { drugName, isActive, storeList: [...] } }`.
  Записи копируются (`{ ...entry }`), пропсы не мутируются.
- Внутри группы аптеки сортируются по суммарному наличию
  (`regionalCount + federalCount`), затем по названию — одинаковый порядок
  для всех источников.
- Над списком выводится сводка: сколько найдено препаратов и аптек.
- Блок рендерится только если `response.success && response.result`; при пустом
  результате показывается карточка «Ничего не найдено» с иконкой и
  `response.message` (текст источника) или подсказкой сбросить фильтры.
- Часы работы (`storeWorkingTime`) в интерфейсе не показываются: поле остаётся
  в едином формате данных, но в карточке скрыто.

Для каждого лекарства (карточка):

- иконка, название;
- чипы: количество аптек — крупная цифра (`text-sm font-bold`) и подпись
  («35 аптек»), статус наличия («есть в N» — только если часть аптек без
  остатка, либо «нет в наличии»);
- кнопка-звездочка: `saveFavourite('drug', drugName)` +
  `checkFavourite('drug', drugName)` — избранное реактивное, `$forceUpdate`
  не используется, сохранённое состояние показывается залитой звездой;
- кнопка-шеврон: раскрывает список аптек (`value.isActive`).

Для каждой аптеки (`storeList`):

- иконка (зелёная при наличии, серая при нулях), `storeName`, чип района;
- количество препаратов — главный акцент карточки: две крупные плитки
  «рег. квота» / «фед. квота» с цифрой `text-xl font-bold`; зелёные при
  `> 0`, серые при `0`;
- сразу под шапкой, в свёрнутом виде, выводится полный адрес
  (`storeAddress`, иначе «Адрес не указан»); адрес оформлен крупным
  полужирным текстом-ссылкой, рядом с адресом — заметная синяя метка
  «На карте» с иконкой карты; ссылка открывает `yandex.ru/maps/?text=<адрес>`
  в новой вкладке (`target="_blank"`, `rel="noopener noreferrer"`);
- при раскрытии тело карточки идёт по приоритету:
  1. «Разбивка по льготам» — список `quotaDetails`, иначе «Нет данных»;
  2. «Доп. информация» — `storeSubway`, `storePhone` (ссылка `tel:`) и
     `actualDate` (через `formatDateTime`);
  3. «Предупреждение» — `notice` в жёлтой плашке, иначе нейтральная плашка
     «Нет данных»;
- предупреждение показывается только в раскрытой карточке, в превью (свёрнутом
  виде) его нет;
- любое отсутствующее значение выводится серым «Нет данных», а не пропадает;
- адаптер `gorzdrav` заполняет `quotaDetails` («Региональная льгота» /
  «Федеральная льгота»), поэтому блок есть у обоих источников;
- кнопка-звездочка: `saveFavourite('store', storeName)`.

### `MedicineTableFilter.vue`

Панель фильтров.

- Импортирует `getDistrictList()` и строит `<v-select>` по районам (`label="name"`).
- Поля района и аптеки привязаны через `v-model` к локальному `reactive`.
- «Применить» эмитит `search` с `{ district, store }`, «Сбросить» очищает
  поля и эмитит `reset`. Родитель (`SearchMedicine`) применяет фильтры
  и запускает поиск.
- Локально подключает CSS `vue-select`
  (`@import "vue-select/dist/vue-select.css"`).

### `FavouriteTable.vue`

Вкладка избранного. Содержит `FavouriteTableMenu` и `MedicineTable`.

- Пропсы: `source` (id источника) и `sourceLabel` (человекочитаемое название).
- По событию `search-medicine` получает `{ query, district, store }`,
  вызывает `searchMedicine({ source, ... })` из `@/api` и отдаёт ответ
  в `MedicineTable`. Есть защита от гонки запросов (`requestId`).
- Во время запроса показывает `LoadingSpinner`, при ошибке — плашку с текстом.

### `FavouriteTableMenu.vue`

Форма поиска по избранному.

- Пропс `sourceLabel` — показывается подсказкой «Источник данных: …».
- `favouriteStoreList` / `favouriteDrugList` — `computed` поверх реактивных
  массивов `favourites.store` / `favourites.drug` из `useSaveFavourite`.
- Три `<v-select>`: аптека, лекарство, район (`getDistrictList()`).
- `searchFavouriteMedicine()` эмитит `searchMedicine` с объектом
  `{ query, district, store }` — без сборки URL, чтобы вызывающий код сам
  выбрал источник.
- `clearFilters()` очищает выбранные значения.

> Пока в localStorage нет избранного, списки опций будут пустыми.

---

## 7. API

В проекте два независимых источника данных. Оба приведены к одному интерфейсу,
поэтому компоненты не знают, откуда пришли данные.

### 7.1. Единый интерфейс

`src/api/index.js` — реестр источников:

```js
export const SOURCES = [gorzdravSource, guSpbSource]
export const DEFAULT_SOURCE = gorzdravSource.id
export function getSource(id) { /* … */ }
export function searchMedicine({ source, query, district, store }) { /* … */ }
```

Каждый модуль в `src/api/sources/*` обязан реализовывать:

| Поле | Тип | Назначение |
| --- | --- | --- |
| `id` | `string` | идентификатор (`'gorzdrav'`, `'guSpb'`) |
| `label` | `string` | полное название для интерфейса |
| `shortLabel` | `string` | короткое название для мобильных |
| `description` | `string` | подсказка (`title`) |
| `search(params)` | `async function` | поиск |

```ts
search({ query: string, district?: string, store?: string }): Promise<{
  success: boolean
  result: StoreRecord[]
  message?: string
}>
```

`result` — **плоский** массив записей единого формата (см. `src/api/normalize.js`):

```jsonc
{
  "drugName": "Название лекарства",
  "storeName": "Название аптеки",
  "storeAddress": "Адрес",
  "storeDistrict": "Район",
  "storeSubway": "Метро",
  "storePhone": "Телефон",
  "storeWorkingTime": "Часы работы",
  "actualDate": "2026-11-15T14:34:24",  // всегда ISO-подобная строка
  "regionalCount": 3,
  "federalCount": 0,
  "notice": "Примечание источника",
  "quotaDetails": [{ "code": "REG", "name": "…", "count": 30 }]
}
```

`normalize.js` также содержит хелперы: `toIsoDate` (приводит `15.11.2026 14:34:24`
к ISO), `formatDateTime` (вывод в интерфейсе), `splitAddress` (адрес и
примечание разделены `*`), `extractPhone`, `normalizeDistrict` (сравнение
районов без суффикса «район») и `createStoreRecord` (гарантирует набор полей).

### 7.2. Источник `gorzdrav`

Портал «Здоровье Петербуржца» (`src/api/sources/gorzdrav.js`).

```
GET https://gorzdrav.spb.ru/_api/api/v2/medication/pharmacies/search
  ?nom=<название лекарства>
  &isLgot=true
  &district=<район>
  &drugStore=<аптека>
```

- Авторизация не требуется, токенов нет.
- API отдаёт `Access-Control-Allow-Origin` с отражением `Origin`, поэтому
  CORS-прокси не нужен.
- В production запросы идут напрямую на `gorzdrav.spb.ru`, в dev — через
  `/gorzdrav-api` (см. раздел 8).
- Записи API уже почти совпадают с единым форматом: адаптер прогоняет их через
  `createStoreRecord` и дополнительно собирает `quotaDetails`
  («Региональная льгота» / «Федеральная льгота» из `regionalCount` /
  `federalCount`), чтобы блок «Разбивка по льготам» был и у этого источника.

### 7.3. Источник `guSpb`

Портал госуслуг Санкт-Петербурга (`src/api/sources/guSpb.js`), тот же API,
что использует страница
`https://eservice.gu.spb.ru/portalFront/resources/portal.html#medicament`.

```
GET https://eservice.gu.spb.ru/portalFront/proxy/async
  ?operation=getMedicament
  &api=v2
  &filter=<название лекарства>
  &place=<адрес/номер аптеки>      // необязательно
```

Справочник видов льгот (нужен для разделения квот):

```
GET https://eservice.gu.spb.ru/portalFront/proxy/async
  ?operation=getMedicament&api=v2&filter=&dict=true
```

- Авторизация не требуется.
- API **не отдаёт** `Access-Control-Allow-Origin`, поэтому из браузера
  напрямую недоступен: в dev обязателен прокси `/gu-spb-api`, в production —
  серверный прокси (см. раздел 8).
- Сервер отвечает JSON только при «браузерном» `Referer`
  (`https://eservice.gu.spb.ru/portalFront/resources/portal.html`), иначе
  отдаёт HTML-страницу портала. Заголовок подставляет прокси.
- Формат ответа: `{ status: "SUCCESS", model: { result: [...] } }`, ошибки —
  `{ status: "IVALIDFORM", errors: "По Вашему запросу ничего не найдено" }`.
  Адаптер превращает «ничего не найдено» в `{ success: true, result: [] }`
  с `message`.
- Иерархия `лекарство → районы → аптеки` разворачивается в плоский массив,
  адрес и примечание разделяются по `*`, телефон извлекается из примечания.
- `place` фильтрует по адресу/номеру аптеки на стороне сервера; район
  фильтруется на клиенте через `normalizeDistrict`.
- Квоты приходят кодами (`REG`, `FED`, …). Справочник `dict` сопоставляет код
  с `lgotType`, по нему считается `regionalCount` / `federalCount`, а полный
  список попадает в `quotaDetails`.

---

## 8. Сертификат НУЦ Минцифры

С 27 октября портал «Здоровье петербуржца» перешёл на сертификат безопасности
Национального удостоверяющего центра (НУЦ) Минцифры. Тот же центр выпустил
сертификат и для `eservice.gu.spb.ru`. Цепочка:

```
gorzdrav.spb.ru    <-  Russian Trusted Sub CA  <-  Russian Trusted Root CA
eservice.gu.spb.ru <-  Russian Trusted Sub CA  <-  Russian Trusted Root CA
```

Корневой сертификат не входит в доверенные хранилища Windows/macOS/Linux и
браузеров (кроме Яндекс Браузера), поэтому прямой `fetch` к API падает с
`net::ERR_CERT_AUTHORITY_INVALID`.

### Как это обходится в dev-режиме

- `certs/russian-trusted-root-ca.pem` — публичный корневой сертификат НУЦ
  (скачан с `https://gu-st.ru/content/Other/doc/russiantrustedca.pem`).
- `vue.config.js` поднимает два dev-прокси:
  - `/gorzdrav-api/*` → `https://gorzdrav.spb.ru/*`;
  - `/gu-spb-api/*` → `https://eservice.gu.spb.ru/portalFront/proxy/async`.

  Оба с `secure: true` и `ca: <этот сертификат>`. Node.js доверяет сертификату,
  браузер общается с dev-сервером по обычному HTTP — установка сертификата на
  машину разработчика не нужна. Прокси для `gu-spb-api` дополнительно
  подставляет `Referer` и `Accept`, иначе сервер отдаёт HTML вместо JSON.
- Адаптеры в `src/api/sources/*` в `NODE_ENV === 'development'` обращаются к
  относительным путям `/gorzdrav-api/...` и `/gu-spb-api`, а в production — к
  абсолютным URL порталов.

> `gu-spb-api` нужен не только из-за сертификата: API госуслуг не отдаёт
> CORS-заголовки, поэтому статическая production-сборка без серверного прокси
> к нему обратиться не сможет.

### Варианты для production

1. **Серверный прокси** (Node/Express, serverless-функция, nginx) с тем же
   корневым сертификатом в доверенных. Браузер пользователя вообще не обращается
   к `gorzdrav.spb.ru`, установка сертификата не требуется. Рекомендуемый
   вариант для публичного приложения.
2. **Установка сертификата пользователем** — инструкция
   `https://www.gosuslugi.ru/crt` (Windows/macOS/Android/iOS) или Яндекс Браузер.
3. **Публичные CORS-прокси** — не рекомендуются: не гарантируют доступность и
   пропускают данные через третью сторону.

Отключать проверку TLS (`rejectUnauthorized: false`, `curl -k`, `NODE_TLS_REJECT_UNAUTHORIZED=0`)
можно только локально для отладки: это делает соединение уязвимым к MITM.

### Сообщение в интерфейсе

`CertificateNotice.vue` — жёлтая плашка над вкладками: по умолчанию свёрнута,
показывает краткий текст Минцифры с рекомендацией воспользоваться Яндекс
Браузером или установить сертификат при проблемах с отображением данных,
ссылку на инструкцию и кнопку «Свернуть/Подробнее» (состояние хранится в
`localStorage` под ключом `cert-notice-collapsed`). При ошибке запроса
`SearchMedicine.vue` дополнительно показывает подсказку про сертификат.

---

## 9. Избранное (`localStorage`)

`src/utils/useSaveFavourite.js`:

```js
saveFavourite(code, data) // добавить/удалить значение (toggle)
checkFavourite(code, data) // true, если значение сохранено
```

Ключи хранилища:

| Ключ | Что хранится |
| --- | --- |
| `drug` | массив названий лекарств (`drugName`) |
| `store` | массив названий аптек (`storeName`) |

Значение хранится как JSON-массив строк. Модуль держит реактивные массивы
`favourites.drug` / `favourites.store`, поэтому звездочки и списки избранного
обновляются без ручного `$forceUpdate`. Чтение защищено `try/catch`,
`checkFavourite` сравнивает элементы точно (не подстроки).

---

## 10. Стили

- Используется Tailwind CSS 4: утилитарные классы пишутся прямо в шаблонах
  (`flex`, `max-w-3xl`, `bg-blue-500`, `rounded-xl` и т.д.).
- Tailwind подключён через PostCSS: `postcss.config.js` с
  `@tailwindcss/postcss`, а `src/style.css` содержит `@import "tailwindcss";`.
  Классы генерируются при `npm run serve` / `npm run build`.
- Палитра: синий (`blue`) — основные действия и ссылки, изумрудный (`emerald`)
  — наличие и квоты, янтарный (`amber`) — предупреждения и сертификат,
  серый/`slate` — фон, границы и текст. Цветовые акценты используются дозированно:
  градиентная полоса и логотип в шапке, мягкий градиент фона страницы и шапки
  карточки препарата.
- Тёмная тема: `@custom-variant dark (&:where(.dark, .dark *));` в
  `src/style.css`. Класс `.dark` ставится на `<html>` через `useTheme.js`;
  в `:root` / `.dark` задан `color-scheme` для нативных контролов.
- Для нового UI добавляйте `dark:`-варианты рядом со светлыми классами
  (фон, границы, текст, hover/focus), иначе элемент останется светлым.
- `vue-select` не поддерживает тему из коробки: его тёмные стили
  (`.vs__dropdown-toggle`, `.vs__dropdown-menu`, `.vs__dropdown-option` и др.)
  переопределены в `src/style.css`.
- Основной контейнер страницы — `mx-auto w-full max-w-3xl px-4`; секции
  растягиваются на `w-full`, фиксированные `w-5/6` не используются.
- CSS `vue-select` импортируется в `MedicineTableFilter.vue` (стиль не scoped,
  попадает в общий бандл).
- Иконки — из `@heroicons/vue` (`16/solid` и `24/outline`).

---

## 11. Соглашения

- Новые компоненты — в `src/components`, имя в PascalCase, `<script setup>`.
- Импорты внутри `src` — через алиас `@/...`.
- Стили — Tailwind-классы в разметке; кастомный CSS — в `<style>` компонента.
- У каждого нового элемента интерфейса должны быть `dark:`-варианты; тема
  хранится в `localStorage['theme']` и переключается через `ThemeToggle`.
- API-запросы — только через адаптеры `src/api/sources/*` (единый интерфейс),
  компоненты вызывают `searchMedicine()` из `src/api`.
- ESLint: `plugin:vue/vue3-essential` + `eslint:recommended`,
  правило `no-unused-vars` отключено.
- Перед PR: `npm run lint` и `npm run build`.

---

## 12. Известные ограничения и TODO

- Нет роутера, глобального стора, тестов и типизации.
- `package.json`: `vite`/`@vitejs/plugin-vue` не используются, `vue-select`
  закреплён на beta-версии, `caniuse-lite` устарел.
- CI: `.github/workflows/vueWorkflow` — дубль `build.yml` без расширения
  `.yml` (GitHub его игнорирует) и с опечаткой в username.
- Production-сборка — статика без прокси: `gorzdrav` работает, только если
  браузер пользователя доверяет сертификату НУЦ (Яндекс Браузер или
  установленный сертификат), а `guSpb` не работает вообще — его API не отдаёт
  CORS-заголовки. Для работы «из коробки» нужен серверный прокси (раздел 8).
- Список районов захардкожен; при изменении API его нужно сверять с
  `storeDistrict`.
- Избранное аптек хранится по `storeName`; при совпадении названий у разных
  адресов возможна коллизия.
- Избранное лекарств хранится по `drugName`, а источники называют препараты
  по-разному («Преднизолон таблетки 5 мг №100» и
  «Преднизолон, 5 мг № 100, таблетки»), поэтому сохранённое в одном источнике
  может не найтись в другом.
- Источники отдают разный набор полей: у `guSpb` нет метро, у `gorzdrav` нет
  примечания аптеки. Оформление карточек от этого не зависит: у обоих
  источников одинаковый набор строк и блоков, а отсутствующие значения
  показываются серым «Нет данных». Часы работы не показываются ни для одного
  источника.
- У `guSpb` фильтр по району работает на клиенте (после загрузки ответа),
  фильтр по аптеке — на сервере (`place`).

---

## 13. Типовые задачи

**Добавить компонент**

1. Создать `src/components/MyComponent.vue` с `<script setup>`.
2. Импортировать через `@/components/MyComponent.vue`.
3. Стилизовать Tailwind-классами — они генерируются автоматически.

**Добавить фильтр (например, по метро)**

1. Добавить поле в состояние `SearchMedicine.vue` (`filters`).
2. Передать значение в `searchMedicine({ ... })` и поддержать его в адаптерах
   `src/api/sources/*` (если API его не умеет — отфильтровать на клиенте).
3. Добавить поле в `MedicineTableFilter.vue` и пробросить его через `emit`
   (`defineEmits`), затем обработать событие в родителе.

**Добавить новый источник данных**

1. Создать `src/api/sources/mySource.js` с полями
   `id`, `label`, `shortLabel`, `description` и методом
   `search({ query, district, store })`.
2. Возвращать `{ success, result, message? }`, где `result` — плоский массив,
   собранный через `createStoreRecord` из `src/api/normalize.js`.
3. Зарегистрировать адаптер в массиве `SOURCES` в `src/api/index.js`.
4. Если источнику нужен прокси — добавить маршрут в `vue.config.js`
   (по образцу `/gorzdrav-api` и `/gu-spb-api`) и описать его в разделе 8.

**Изменить формат избранного**

1. Правки в `useSaveFavourite.js`.
2. Проверить `FavouriteTableMenu.vue` (чтение списков) и
   `MedicineTable.vue` (звездочки).
