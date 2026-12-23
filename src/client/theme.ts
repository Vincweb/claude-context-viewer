import { useSyncExternalStore } from 'react'

/** How the page is lit: as the system says, or one way whatever it says. */
export type Theme = 'system' | 'light' | 'dark'

export const THEMES: Theme[] = ['system', 'light', 'dark']

/** Where the choice is kept in this browser. `index.html` reads the same key before the page. */
export const THEME_KEY = 'claude-context.theme'

/** The choice a stored value stands for: anything but a forced theme follows the system. */
export const themeOf = (saved: string | null): Theme =>
  saved === 'light' || saved === 'dark' ? saved : 'system'

const detect = (): Theme => {
  try {
    return themeOf(localStorage.getItem(THEME_KEY))
  } catch {
    // Storage can be off; the system's theme is a fine default.
    return 'system'
  }
}

/**
 * One theme for the whole page, kept at module level like its language. A forced theme is an
 * attribute on `<html>` that the stylesheet reads, already set by `index.html` when the page
 * loads. Without it the page follows the system, live, with nothing here to listen to.
 */
let theme = detect()
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const setTheme = (next: Theme) => {
  if (next === theme) return
  theme = next
  if (next === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = next
  try {
    if (next === 'system') localStorage.removeItem(THEME_KEY)
    else localStorage.setItem(THEME_KEY, next)
  } catch {
    // Not remembering the choice is the only consequence.
  }
  for (const listener of listeners) listener()
}

export const useTheme = () => useSyncExternalStore(subscribe, () => theme)
