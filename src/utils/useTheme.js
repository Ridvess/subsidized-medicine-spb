import {ref} from 'vue'

const STORAGE_KEY = 'theme'
const isDark = ref(false)
let initialized = false

function applyTheme() {
  document.documentElement.classList.toggle('dark', isDark.value)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', isDark.value ? '#020617' : '#2563eb')
}

function initTheme() {
  if (initialized || typeof document === 'undefined') return
  initialized = true
  // Класс уже выставлен inline-скриптом в public/index.html,
  // поэтому здесь только синхронизируем состояние.
  isDark.value = document.documentElement.classList.contains('dark')
}

export function useTheme() {
  initTheme()

  function setTheme(theme) {
    isDark.value = theme === 'dark'
    applyTheme()
    try {
      localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
    } catch (e) {
      // localStorage может быть недоступен — тема просто не сохранится
    }
  }

  return {isDark, setTheme}
}
