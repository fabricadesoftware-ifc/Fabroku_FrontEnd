/**
 * Preferência de tema (claro, escuro ou seguir o sistema), guardada no navegador.
 *
 * O vuetify.ts lê a mesma chave ao criar o app, então a página já abre no tema certo,
 * sem piscar o escuro antes do claro.
 */
import { usePreferredDark, useStorage } from '@vueuse/core'
import { computed, watch } from 'vue'
import { useTheme } from 'vuetify'

export type ThemeMode = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'fabroku-tema'

/** Tema inicial, lido antes do Vuetify existir. Sem preferência salva, fica o escuro de sempre. */
export function initialThemeName (): 'light' | 'dark' {
  if (typeof window === 'undefined') {
    return 'dark'
  }
  const salvo = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (salvo === 'light') {
    return 'light'
  }
  if (salvo === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'dark'
}

export function useThemeMode () {
  const theme = useTheme()
  const mode = useStorage<ThemeMode>(THEME_STORAGE_KEY, 'dark')
  const systemDark = usePreferredDark()

  const resolved = computed<'light' | 'dark'>(() => {
    if (mode.value === 'system') {
      return systemDark.value ? 'dark' : 'light'
    }
    return mode.value
  })

  watch(resolved, name => {
    theme.change(name)
  }, { immediate: true })

  return { mode, resolved }
}
