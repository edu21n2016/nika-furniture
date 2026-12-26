import { useSyncExternalStore } from 'react'
import { prefersReducedMotion } from '../components/wood/shared'

export type Theme = 'light' | 'dark'

// The small script in index.html uses the same key and colours, so the right theme shows before the first paint.
const STORAGE_KEY = 'anika-theme'
const BAR_COLOR: Record<Theme, string> = { light: '#ffffff', dark: '#17110d' }

const root = document.documentElement
const listeners = new Set<() => void>()
const current = (): Theme => (root.classList.contains('dark') ? 'dark' : 'light')

function savedTheme() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // storage can be blocked
  }
}

function apply(theme: Theme) {
  if (theme === current()) return
  const change = () => {
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme])
    listeners.forEach((listener) => listener())
  }
  // One soft fade of the whole page, where the browser can do it.
  if (document.startViewTransition && !document.hidden && !prefersReducedMotion()) document.startViewTransition(change)
  else change()
}

// Follow the device until the visitor chooses, and follow a choice made in another tab.
const device = window.matchMedia('(prefers-color-scheme: dark)')
device.addEventListener('change', () => {
  if (!savedTheme()) apply(device.matches ? 'dark' : 'light')
})
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY && (event.newValue === 'dark' || event.newValue === 'light')) apply(event.newValue)
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current)
  const toggle = () => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark'
    apply(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not saved; the choice still applies for this visit.
    }
  }
  return { theme, toggle }
}
