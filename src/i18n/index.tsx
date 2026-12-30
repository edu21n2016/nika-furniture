import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang, Localized } from '../data/types'
import { am } from './am'
import { en, type Dictionary } from './en'

const dictionaries: Record<Lang, Dictionary> = { en, am }
const STORAGE_KEY = 'anika-lang'

type LanguageContext = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Dictionary
  /** Picks the current language from a bilingual field, falling back to the other one when it is empty. */
  pick: (text: Localized | undefined) => string
}

const Context = createContext<LanguageContext | null>(null)

function initialLang(): Lang {
  // A shared link can force the language: /showroom?lang=am
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (fromUrl === 'en' || fromUrl === 'am') return fromUrl
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'am') return saved
  } catch {
    // Storage can be blocked (private mode); fall through to the browser language.
  }
  return navigator.language?.toLowerCase().startsWith('am') ? 'am' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not saved; the choice still applies for this visit.
    }
  }, [])

  const value = useMemo<LanguageContext>(
    () => ({
      lang,
      setLang,
      t: dictionaries[lang],
      pick: (text) => (text ? text[lang] || text.en || text.am : ''),
    }),
    [lang, setLang],
  )

  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useLanguage() {
  const context = useContext(Context)
  if (!context) throw new Error('useLanguage must be used inside <LanguageProvider>')
  return context
}
