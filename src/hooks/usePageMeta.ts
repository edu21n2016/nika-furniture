import { useEffect } from 'react'
import { useLanguage } from '../i18n'

/** Sets the browser tab title and meta description for the current page. */
export function usePageMeta(title?: string, description?: string) {
  const { t } = useLanguage()
  useEffect(() => {
    document.title = title ? `${title} — ANIKA` : t.meta.home
    document.querySelector('meta[name="description"]')?.setAttribute('content', description || t.meta.description)
  }, [title, description, t])
}
