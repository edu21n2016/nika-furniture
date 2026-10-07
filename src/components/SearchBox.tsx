import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useLanguage } from '../i18n'

/** "Find a piece" form that opens the showroom with the search applied. */
export function SearchBox({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    navigate(value ? `/showroom?q=${encodeURIComponent(value)}` : '/showroom')
  }

  return (
    <form role="search" onSubmit={submit} className={`flex ${className}`}>
      <label className="relative flex-1">
        <span className="sr-only">{t.search.label}</span>
        <Search size={17} className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 ${dark ? 'text-white/50' : 'text-ink-muted'}`} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.search.placeholder}
          className={`h-12 w-full rounded-l-ui border pl-11 pr-4 text-[15px] outline-none transition ${
            dark ? 'border-white/15 bg-white/5 text-white placeholder:text-white/45 focus:border-white/50' : 'border-ink/15 bg-white text-ink placeholder:text-ink-muted/70 focus:border-ink'
          }`}
        />
      </label>
      <button type="submit" className="btn rounded-l-none bg-brand text-white hover:bg-brand-dark">
        {t.search.submit}
      </button>
    </form>
  )
}

/** Lower-case text of every searchable field of a product, in both languages. */
export function matchesQuery(fields: Array<{ en: string; am: string } | undefined>, query: string) {
  const haystack = fields
    .flatMap((field) => (field ? [field.en, field.am] : []))
    .join(' ')
    .toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term))
}
