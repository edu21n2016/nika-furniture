import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { ShowroomHeader } from '../components/ShowroomHeader'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States'
import { brandMedia } from '../config/media'
import { getProducts, getRooms } from '../data/api'
import type { Product } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'
import { matchesQuery } from '../lib/search'

const grid = 'grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8'

/** Extra filters beside the rooms, kept in the address as ?show=. */
const SHOW = {
  new: (product: Product) => product.tag === 'new',
  offer: (product: Product) => Boolean(product.offer),
}
type Show = keyof typeof SHOW
const shows = Object.keys(SHOW) as Show[]

type Place = { span: string; shape: string; fill?: boolean }

/** Places on the gallery wall for wide screens. Smaller screens show equal cards. */
const TALL = 'aspect-square sm:aspect-[4/5] lg:aspect-auto lg:h-[34rem]'
const SMALL = 'aspect-square sm:aspect-[4/5] lg:aspect-auto lg:h-80'
const BIG = 'aspect-square sm:aspect-[4/5]'
/** One result alone stands in the middle. */
const SINGLE: Place[] = [{ span: 'sm:col-span-2 lg:col-span-8 lg:col-start-3', shape: TALL }]
const PAIRS: Place[][] = [
  [{ span: 'lg:col-span-7 lg:col-start-1', shape: TALL }, { span: 'lg:col-span-5', shape: TALL }],
  [{ span: 'lg:col-span-5 lg:col-start-1', shape: TALL }, { span: 'lg:col-span-7', shape: TALL }],
]
/** One big photo beside two small ones, first at the right and then at the left. */
const TRIOS: Place[][] = [
  [{ span: 'lg:col-span-5 lg:col-start-1', shape: SMALL }, { span: 'lg:col-span-7 lg:col-start-6 lg:row-span-2', shape: BIG, fill: true }, { span: 'lg:col-span-5 lg:col-start-1', shape: SMALL }],
  [{ span: 'lg:col-span-7 lg:col-start-1 lg:row-span-2', shape: BIG, fill: true }, { span: 'lg:col-span-5 lg:col-start-8', shape: SMALL }, { span: 'lg:col-span-5 lg:col-start-8', shape: SMALL }],
]

/** Pairs and trios take turns, and no piece is left alone at the end. */
function wallPlaces(count: number) {
  const places: Place[] = []
  let pairs = 0
  let trios = 0
  for (let left = count, pair = true; left > 0; pair = !pair) {
    let size = Math.min(left, pair ? 2 : 3)
    if (left - size === 1) size = size === 2 ? 3 : 2
    places.push(...(size === 1 ? SINGLE : size === 2 ? PAIRS[pairs++ % 2] : TRIOS[trios++ % 2]))
    left -= size
  }
  return places
}

export function Showroom() {
  const { t, pick } = useLanguage()
  const [params, setParams] = useSearchParams()
  const { hash, key: locationKey } = useLocation()
  const resultsRef = useRef<HTMLElement>(null)
  const rooms = useApi(getRooms)
  const products = useApi(() => getProducts())

  const roomSlug = params.get('room')
  const query = params.get('q') ?? ''
  const show = shows.find((value) => value === params.get('show'))
  const activeRoom = rooms.data?.find((room) => room.slug === roomSlug)
  const visible = products.data?.filter((product) => {
    if (activeRoom && product.room !== activeRoom.slug) return false
    if (show && !SHOW[show](product)) return false
    if (!query.trim()) return true
    const room = rooms.data?.find((entry) => entry.slug === product.room)
    return matchesQuery([product.name, product.summary, product.material, product.finish, room?.name], query)
  })
  const places = wallPlaces(visible?.length ?? 0)
  usePageMeta(activeRoom ? `${pick(activeRoom.name)} — ${t.meta.showroom}` : t.meta.showroom, activeRoom ? pick(activeRoom.tagline) : t.showroom.lead)

  // A search from the header ends with #results: go straight to the pieces.
  const loaded = Boolean(products.data)
  useEffect(() => {
    if (hash !== '#results' || !loaded) return undefined
    const frame = requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'instant' }))
    return () => cancelAnimationFrame(frame)
  }, [hash, locationKey, loaded])

  // The field keeps its own text: the address updates a moment later, which would drop letters typed quickly.
  const fieldRef = useRef<HTMLInputElement>(null)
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

  return (
    <>
      <ShowroomHeader photo={activeRoom?.cover ?? brandMedia.showroom} title={activeRoom ? pick(activeRoom.name) : t.showroom.title} lead={activeRoom ? pick(activeRoom.tagline) : t.showroom.lead} />

      <section ref={resultsRef} className="scroll-mt-28 pb-20 sm:pb-28">
        <div className="container-site">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Room filter. Plain links, so every filtered view has its own shareable URL. */}
            <nav aria-label={t.nav.browseRooms} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
              <Link to={filterLink(null, show)} aria-current={!roomSlug ? 'page' : undefined} className="chip shrink-0">
                {t.showroom.all}
              </Link>
              {rooms.data?.map((room) => (
                <Link key={room.slug} to={filterLink(room.slug, show)} aria-current={roomSlug === room.slug ? 'page' : undefined} className="chip shrink-0">
                  {pick(room.name)}
                </Link>
              ))}
            </nav>

            <div role="search" className="relative w-full lg:max-w-sm">
              <label htmlFor="showroom-search" className="sr-only">
                {t.search.label}
              </label>
              <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                ref={fieldRef}
                id="showroom-search"
                type="search"
                value={text}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.search.placeholder}
                className="field h-12 py-0 pl-11 pr-12"
              />
              {text && (
                <button type="button" onClick={() => setQuery('')} aria-label={t.search.clear} className="btn-icon absolute right-0.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink">
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {visible && (
            <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <p className="text-sm text-ink-muted" aria-live="polite">
                {query.trim() ? t.search.results(visible.length, query.trim()) : t.common.pieces(visible.length)}
              </p>
              {/* New and on offer. A second press takes the filter off. */}
              <div className="flex gap-2">
                {shows.filter((value) => value === show || products.data?.some(SHOW[value])).map((value) => (
                  <Link key={value} to={filterLink(roomSlug, value === show ? undefined : value)} aria-current={value === show ? 'page' : undefined} className="chip chip-brand gap-2">
                    {t.showroom.show[value]}
                    {value === show && <X size={14} aria-hidden="true" />}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {products.error || rooms.error ? (
            <ErrorState />
          ) : !visible ? (
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <EmptyState text={query.trim() ? t.search.noResults(query.trim()) : show ? t.showroom.emptyFilter : t.showroom.empty} />
          ) : (
            <div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-14">
              {visible.map((product, index) => (
                <div key={product.slug} className={places[index].span}>
                  <ProductCard
                    product={product}
                    room={rooms.data?.find((room) => room.slug === product.room)}
                    shape={places[index].shape}
                    fill={places[index].fill}
                    sizes="(min-width: 1024px) 58vw, (min-width: 640px) 50vw, 100vw"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="on-mist py-14 sm:py-20">
        <div className="container-site flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{t.showroom.askTitle}</h2>
            <p className="lead mt-4 max-w-xl">{t.showroom.askLead}</p>
          </div>
          <div className="lg:shrink-0">
            <ContactActions channels={['call', 'telegram', 'whatsapp']} />
          </div>
        </div>
      </section>
    </>
  )
}
