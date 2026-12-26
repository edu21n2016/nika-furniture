import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { OrderTicket } from '../components/OrderTicket'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, ErrorState } from '../components/States'
import { TimberStack, type Board } from '../components/TimberStack'
import { brandMedia } from '../config/media'
import { getProducts, getRooms } from '../data/api'
import type { Product, Room } from '../data/types'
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

type Place = { span: string; shape: string }

/** On wide screens every row has one height, so a whole piece is always seen at once. */
const ROW = 'lg:aspect-auto lg:h-[clamp(20rem,62vh,38rem)]'
const TALL = `aspect-square sm:aspect-[4/5] ${ROW}`
/** The last of three takes a full line on tablets, so no hole is left beside it. */
const WIDE = `aspect-square sm:aspect-[8/5] ${ROW}`
const SINGLE: Place[] = [{ span: 'sm:col-span-2 lg:col-span-8 lg:col-start-3', shape: WIDE }]
const PAIRS: Place[][] = [
  [{ span: 'lg:col-span-7', shape: TALL }, { span: 'lg:col-span-5', shape: TALL }],
  [{ span: 'lg:col-span-5', shape: TALL }, { span: 'lg:col-span-7', shape: TALL }],
  [{ span: 'lg:col-span-8', shape: TALL }, { span: 'lg:col-span-4', shape: TALL }],
  [{ span: 'lg:col-span-6', shape: TALL }, { span: 'lg:col-span-6', shape: TALL }],
]
const TRIOS: Place[][] = [
  [{ span: 'lg:col-span-4 xl:col-span-3', shape: TALL }, { span: 'lg:col-span-4', shape: TALL }, { span: 'sm:col-span-2 lg:col-span-4 xl:col-span-5', shape: WIDE }],
  [{ span: 'lg:col-span-4 xl:col-span-5', shape: TALL }, { span: 'lg:col-span-4 xl:col-span-3', shape: TALL }, { span: 'sm:col-span-2 lg:col-span-4', shape: WIDE }],
]

/** Rows of two and three take turns, and no piece is left alone at the end. */
function wallPlaces(count: number) {
  const places: Place[] = []
  let pairs = 0
  let trios = 0
  for (let left = count, pair = true; left > 0; pair = !pair) {
    let size = Math.min(left, pair ? 2 : 3)
    if (left - size === 1) size = size === 2 ? 3 : 2
    places.push(...(size === 1 ? SINGLE : size === 2 ? PAIRS[pairs++ % PAIRS.length] : TRIOS[trios++ % TRIOS.length]))
    left -= size
  }
  return places
}

function Wall({ products, rooms }: { products: Product[]; /** Given when the cards should name their room. */ rooms?: Room[] }) {
  const places = wallPlaces(products.length)
  return (
    <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-12">
      {products.map((product, index) => (
        <div key={product.slug} className={places[index].span}>
          <ProductCard product={product} room={rooms?.find((room) => room.slug === product.room)} shape={places[index].shape} sizes="(min-width: 1024px) 58vw, (min-width: 640px) 50vw, 100vw" />
        </div>
      ))}
    </div>
  )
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
  const found = products.data?.filter((product) => {
    if (show && !SHOW[show](product)) return false
    if (!query.trim()) return true
    const room = rooms.data?.find((entry) => entry.slug === product.room)
    return matchesQuery([product.name, product.summary, product.material, product.finish, room?.name], query)
  })
  const visible = activeRoom ? found?.filter((product) => product.room === activeRoom.slug) : found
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

  return (
    <>
      <TimberStack
        boards={boards}
        active={activeRoom?.slug ?? null}
        title={activeRoom ? pick(activeRoom.tagline) : t.showroom.title}
        lead={activeRoom ? undefined : t.showroom.lead}
        photo={activeRoom?.top?.photo ?? activeRoom?.cover ?? brandMedia.showroom}
        focus={activeRoom?.top?.focus}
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
            <div className="flex items-center gap-2 sm:gap-3 lg:w-[min(38rem,55%)] lg:shrink-0">
            {/* New and on offer. A second press takes the filter off. */}
            {shows.filter((value) => value === show || products.data?.some(SHOW[value])).map((value) => (
              <Link key={value} to={filterLink(roomSlug, value === show ? undefined : value)} aria-current={value === show ? 'page' : undefined} className="chip chip-brand shrink-0 gap-1.5 max-sm:px-3">
                {t.showroom.show[value]}
                {value === show && <X size={14} aria-hidden="true" />}
              </Link>
            ))}
            <div role="search" className="relative min-w-0 flex-1">
              <label htmlFor="showroom-search" className="sr-only">
                {t.search.label}
              </label>
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted sm:left-4" />
              <input
                ref={fieldRef}
                id="showroom-search"
                type="search"
                value={text}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t.search.placeholder}
                className={`field h-11 !min-h-0 text-ellipsis py-0 pl-9 sm:pl-11 ${text ? 'pr-11' : 'pr-3'}`}
              />
              {text && (
                <button type="button" onClick={() => setQuery('')} aria-label={t.search.clear} className="btn-icon absolute right-0 top-0 text-ink-muted hover:text-ink">
                  <X size={16} />
                </button>
              )}
            </div>
            </div>
          </div>

          {products.error || rooms.error ? (
            <ErrorState />
          ) : !visible || !rooms.data ? (
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <div className="py-6 sm:py-10">
              <OrderTicket note={searching ? t.search.noResults(query.trim()) : show ? t.showroom.emptyFilter : t.showroom.empty} />
            </div>
          ) : (
            <Wall products={visible} rooms={activeRoom ? undefined : rooms.data} />
          )}
        </div>
      </section>

      {/* An empty result already shows the ticket. */}
      {visible?.length !== 0 && (
        <section className="on-mist py-12 sm:py-16">
          <div className="container-site">
            <OrderTicket />
          </div>
        </section>
      )}
    </>
  )
}
