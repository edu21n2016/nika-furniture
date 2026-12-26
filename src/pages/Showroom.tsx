import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { AskSofa } from '../components/AskSofa'
import { PieceRows } from '../components/PieceRows'
import { Price } from '../components/Price'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, ErrorState } from '../components/States'
import { TimberStack, type Board } from '../components/TimberStack'
import { brandMedia } from '../config/media'
import { getProducts, getRooms } from '../data/api'
import type { Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { prefersReducedMotion } from '../components/wood/shared'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'
import { ratioOf } from '../lib/photoRows'
import { matchesQuery } from '../lib/search'

const grid = 'grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8'

/** Extra filters beside the rooms, kept in the address as ?show=. */
const SHOW = {
  new: (product: Product) => product.tag === 'new',
  offer: (product: Product) => Boolean(product.offer),
}
type Show = keyof typeof SHOW
const shows = Object.keys(SHOW) as Show[]

/** One piece alone. On wide screens its details stand beside the photo, so no side is empty. */
function OnePiece({ product, room }: { product: Product; room?: Room }) {
  const { t, pick } = useLanguage()
  const tall = ratioOf(product.photos[0]) < 1.1
  const rows = [
    [t.product.material, product.material],
    [t.product.dimensions, product.dimensions],
    [t.product.finish, product.finish],
  ] as const
  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-8">
      <div className={`${tall ? 'lg:col-span-5' : 'lg:col-span-8'} lg:[&_.card-foot]:hidden lg:[&_.hover-details]:hidden`}>
        <ProductCard product={product} room={room} ratio={Math.max(0.9, ratioOf(product.photos[0]))} shape="w-full lg:h-[64vh] lg:min-h-80 lg:!aspect-auto" sizes="(min-width: 1024px) 66vw, 100vw" />
      </div>
      <div className={`arch-sm hidden flex-col justify-center bg-mist p-8 lg:flex xl:p-10 ${tall ? 'lg:col-span-7' : 'lg:col-span-4'}`}>
        <p className="h-title text-xl xl:text-2xl">{pick(product.summary)}</p>
        <dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2.5">
          {rows.map(([label, value]) => (
            <Fragment key={label}>
              <dt className="text-ink-muted">{label}</dt>
              <dd className="font-semibold">{pick(value)}</dd>
            </Fragment>
          ))}
        </dl>
        <Price product={product} className="mt-6 text-2xl" />
        <Link to={`/showroom/${product.slug}`} className="btn btn-primary mt-6 self-start">
          {t.common.viewPiece}
        </Link>
      </div>
    </div>
  )
}

/** Pieces shown at first, and added by each press of "Show more". */
const PAGE = 12
/** How many are open on each visited address, so the Back button returns to the same place. */
const opened = new Map<string, number>()

export function Showroom() {
  const { t, pick } = useLanguage()
  const [params, setParams] = useSearchParams()
  const { hash, key: locationKey } = useLocation()
  // The Back button returns to the old place instead (see App.tsx).
  const toSearch = useNavigationType() !== 'POP' && hash === '#results'
  const resultsRef = useRef<HTMLElement>(null)
  const fieldRef = useRef<HTMLInputElement>(null)
  const rooms = useApi(getRooms)
  const products = useApi(() => getProducts())

  const roomSlug = params.get('room')
  const query = params.get('q') ?? ''
  const show = shows.find((value) => value === params.get('show'))
  const activeRoom = rooms.data?.find((room) => room.slug === roomSlug)
  const found = products.data?.filter((product) => {
    if (show && !SHOW[show](product)) return false
    if (!query.trim()) return true
    const room = rooms.data?.find((entry) => entry.slug === product.room)
    return matchesQuery([product.name, product.summary, product.material, product.finish, room?.name], query)
  })
  const visible = activeRoom ? found?.filter((product) => product.room === activeRoom.slug) : found
  usePageMeta(activeRoom ? `${pick(activeRoom.name)} — ${t.meta.showroom}` : t.meta.showroom, activeRoom ? pick(activeRoom.tagline) : t.showroom.lead)

  // The Search button in the header ends with #results: the search bar is ready to type at once, and the page goes to it when the pieces are there.
  useEffect(() => {
    if (!toSearch) return
    fieldRef.current?.focus({ preventScroll: true })
    // The bar stretches open from its right end.
    if (!prefersReducedMotion()) fieldRef.current?.form?.animate({ clipPath: ['inset(0 0 0 72%)', 'inset(0)'] }, { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' })
  }, [toSearch, locationKey])
  const loaded = Boolean(products.data)
  useEffect(() => {
    if (!toSearch || !loaded) return undefined
    const frame = requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [toSearch, locationKey, loaded])

  // The field keeps its own text: the address updates a moment later, which would drop letters typed quickly.
  const [text, setText] = useState(query)
  useEffect(() => {
    if (document.activeElement !== fieldRef.current) setText(query)
  }, [query])
  const setQuery = (value: string) => {
    setText(value)
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    setParams(next, { replace: true })
  }
  // Every filter link keeps the other choices.
  const filterLink = (slug?: string | null, nextShow?: Show) => {
    const next = new URLSearchParams()
    if (slug) next.set('room', slug)
    if (nextShow) next.set('show', nextShow)
    if (query) next.set('q', query)
    const search = next.toString()
    return `/showroom${search ? `?${search}` : ''}`
  }

  // The number on each board is what the visitor will see after pressing it.
  const boards: Board[] = [
    { slug: null, name: t.showroom.all, count: found?.length ?? 0, to: filterLink(null, show) },
    ...(rooms.data ?? []).map((room) => ({
      slug: room.slug,
      name: pick(room.name),
      count: found?.filter((product) => product.room === room.slug).length ?? 0,
      to: filterLink(room.slug, show),
    })),
  ]
  const searching = Boolean(query.trim())
  const [, redraw] = useState(0)
  const open = opened.get(locationKey) ?? PAGE
  // Never leave only one or two behind the button.
  const limit = visible && visible.length <= open + 3 ? visible.length : open

  return (
    <>
      <TimberStack
        boards={boards}
        active={activeRoom?.slug ?? null}
        title={activeRoom ? pick(activeRoom.tagline) : t.showroom.title}
        lead={activeRoom ? undefined : t.showroom.lead}
        photo={activeRoom?.top?.photo ?? activeRoom?.cover ?? brandMedia.showroom}
        focus={activeRoom ? activeRoom.top?.focus : '50% 22%'}
        resultsRef={resultsRef}
      />

      <section ref={resultsRef} className="scroll-mt-[124px] pb-16 pt-6 sm:pb-20 lg:scroll-mt-[136px] lg:pt-8">
        <div className="container-site">
          <div className="mb-4 flex flex-col gap-x-8 gap-y-3 sm:mb-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Always the same words as the chosen board. */}
            <div className="flex flex-wrap items-baseline gap-x-4">
              <h1 className="h-display wood-text text-[1.65rem] sm:text-4xl xl:text-5xl">{activeRoom ? pick(activeRoom.name) : t.showroom.all}</h1>
              {visible && (
                <p className="text-ink-muted" aria-live="polite">
                  {searching ? t.search.results(visible.length, query.trim()) : t.common.pieces(visible.length)}
                </p>
              )}
            </div>
            <div className="group/tools flex items-center gap-2 sm:gap-3 lg:w-[min(38rem,55%)] lg:shrink-0">
            {/* New and on offer. A second press takes the filter off. On phones they make room while someone searches. */}
            {shows.filter((value) => value === show || products.data?.some(SHOW[value])).map((value) => (
              <Link key={value} to={filterLink(roomSlug, value === show ? undefined : value)} aria-current={value === show ? 'page' : undefined} className={`chip chip-brand shrink-0 gap-1.5 max-sm:px-3 ${value === show ? '' : text ? 'max-sm:hidden' : 'max-sm:group-has-[input:focus]/tools:hidden'}`}>
                {t.showroom.show[value]}
                {value === show && <X size={14} aria-hidden="true" />}
              </Link>
            ))}
              <form
                role="search"
                onSubmit={(event) => {
                  // The pieces are already filtered: only put the phone keyboard away.
                  event.preventDefault()
                  fieldRef.current?.blur()
                }}
                className="search-bar min-w-0 flex-1"
              >
                <input
                  ref={fieldRef}
                  type="search"
                  enterKeyHint="search"
                  aria-label={t.search.label}
                  value={text}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.search.placeholder}
                  className="h-full min-w-0 flex-1 text-ellipsis bg-transparent pl-3 text-base text-white caret-white outline-none placeholder:text-white/85 focus-visible:ring-0 focus-visible:ring-offset-0 sm:pl-4 [&::-webkit-search-cancel-button]:hidden"
                />
                {text ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      fieldRef.current?.focus()
                    }}
                    aria-label={t.search.clear}
                    className="search-bar-button"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" onClick={() => fieldRef.current?.focus()} aria-label={t.search.submit} className="search-bar-button">
                    <Search size={18} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                )}
              </form>
            </div>
          </div>

          {products.error || rooms.error ? (
            <ErrorState />
          ) : !visible || !rooms.data ? (
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <div className="grid justify-items-center gap-8 pb-6 pt-2">
              <Link to="/showroom" className="btn btn-outline">
                {t.home.viewAll}
              </Link>
              <AskSofa message={searching ? t.contact.searchMessage(query.trim()) : undefined} note={searching ? t.search.noResults(query.trim()) : show ? t.showroom.emptyFilter : t.showroom.empty} />
            </div>
          ) : (
            <>
              {visible.length === 1 ? (
                <OnePiece product={visible[0]} room={rooms.data.find((room) => room.slug === visible[0].room)} />
              ) : (
                <PieceRows products={visible} rooms={activeRoom ? undefined : rooms.data} limit={limit} />
              )}
              {visible.length > limit && (
                <p className="mt-12 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      opened.set(locationKey, limit + PAGE)
                      redraw((value) => value + 1)
                    }}
                    className="btn btn-outline"
                  >
                    {t.showroom.showMore}
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </section>

      {/* An empty result already shows the sofa. */}
      {visible?.length !== 0 && (
        <section className="on-mist py-12 sm:py-16">
          <div className="container-site">
            <AskSofa />
          </div>
        </section>
      )}
    </>
  )
}
