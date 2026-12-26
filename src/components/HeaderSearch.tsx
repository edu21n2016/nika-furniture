import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { useLanguage } from '../i18n'

const pieces = (params: URLSearchParams) => {
  const search = params.toString()
  return `/showroom${search ? `?${search}` : ''}#results`
}

/**
 * The wooden Search button. It stretches into a search bar in the same place and shows the
 * showroom's pieces, which narrow down while typing.
 */
export function HeaderSearch() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inShowroom = pathname === '/showroom'
  // Kept here as well: the address updates a moment later, which would drop letters typed quickly.
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onPointer)
    return () => window.removeEventListener('pointerdown', onPointer)
  }, [open])

  const start = () => {
    setOpen(true)
    setQuery(inShowroom ? (params.get('q') ?? '') : '')
    navigate(pieces(inShowroom ? params : new URLSearchParams()), { replace: inShowroom })
  }
  const search = (value: string) => {
    setQuery(value)
    const next = new URLSearchParams(inShowroom ? params : undefined)
    if (value) next.set('q', value)
    else next.delete('q')
    navigate(pieces(next), { replace: true })
  }
  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }
  // The pieces are already filtered: only put the phone keyboard away.
  const submit = (event: FormEvent) => {
    event.preventDefault()
    close()
  }

  return (
    // On phones the bar covers the whole header row; on small laptops it covers the buttons beside it; on wide screens it grows to the left of its button.
    <div ref={wrapRef} className="xl:relative">
      <button ref={buttonRef} type="button" onClick={start} aria-expanded={open} aria-label={t.nav.search} className="btn-wood lg:px-4">
        <Search size={19} strokeWidth={2.5} aria-hidden="true" />
        <span className="hidden lg:inline">{t.search.submit}</span>
      </button>
      {open && (
        <form
          role="search"
          onSubmit={submit}
          onKeyDown={(event) => event.key === 'Escape' && close()}
          className="search-bar absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 sm:inset-x-6 lg:inset-x-auto lg:right-0 lg:w-full xl:w-[272px] 2xl:w-[330px]"
        >
          <input
            autoFocus
            type="search"
            enterKeyHint="search"
            aria-label={t.search.label}
            value={query}
            onChange={(event) => search(event.target.value)}
            placeholder={t.search.placeholder}
            className="h-full min-w-0 flex-1 bg-transparent pl-4 text-base text-white caret-white outline-none focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-white/85 [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            onClick={() => {
              if (query) search('')
              close()
            }}
            aria-label={query ? t.search.clear : t.common.close}
            className="grid h-full w-10 shrink-0 place-items-center text-white/80 hover:text-white focus-visible:ring-inset focus-visible:ring-white focus-visible:ring-offset-0"
          >
            <X size={18} />
          </button>
          <button type="submit" aria-label={t.search.submit} className="mr-1 grid h-10 w-11 shrink-0 place-items-center rounded-ui rounded-tr-[13px] bg-brand transition-colors hover:bg-brand-dark focus-visible:ring-inset focus-visible:ring-white focus-visible:ring-offset-0">
            <Search size={19} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </form>
      )}
    </div>
  )
}
