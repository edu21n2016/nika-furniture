import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import { ShowroomHeader } from '../components/ShowroomHeader'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States'
import { brandMedia } from '../config/media'
import { getProducts, getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'
import { matchesQuery } from '../lib/search'

const grid = 'grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8'

type Place = { span: string; shape: string; fill?: boolean }

/** Places on the gallery wall for wide screens. Smaller screens show equal cards. */
const TALL = 'aspect-square sm:aspect-[4/5] lg:aspect-auto lg:h-[34rem]'
const SMALL = 'aspect-square sm:aspect-[4/5] lg:aspect-auto lg:h-80'
const BIG = 'aspect-square sm:aspect-[4/5]'
const SINGLE: Place[] = [{ span: 'lg:col-span-7', shape: TALL }]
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
  const activeRoom = rooms.data?.find((room) => room.slug === roomSlug)
  const visible = products.data?.filter((product) => {
    if (activeRoom && product.room !== activeRoom.slug) return false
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
  // Room links keep the current search.
  const roomLink = (slug?: string) => {
    const next = new URLSearchParams()
    if (slug) next.set('room', slug)
    if (query) next.set('q', query)
    const search = next.toString()
    return `/showroom${search ? `?${search}` : ''}`
  }

  return (
    <>
      <ShowroomHeader photo={activeRoom?.cover ?? brandMedia.showroom} title={activeRoom ? pick(activeRoom.name) : t.showroom.title} lead={activeRoom ? pick(activeRoom.tagline) : t.showroom.lead} />

      <section ref={resultsRef} className="scroll-mt-28 pb-20 sm:pb-28">
        <div className="container-site">
          <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Room filter. Plain links, so every filtered view has its own shareable URL. */}
            <nav aria-label={t.nav.browseRooms} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
              <Link to={roomLink()} aria-current={!roomSlug ? 'page' : undefined} className="chip shrink-0">
                {t.showroom.all}
              </Link>
              {rooms.data?.map((room) => (
                <Link key={room.slug} to={roomLink(room.slug)} aria-current={roomSlug === room.slug ? 'page' : undefined} className="chip shrink-0">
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
            <p className="mb-6 text-sm text-ink-muted" aria-live="polite">
              {query.trim() ? t.search.results(visible.length, query.trim()) : t.common.pieces(visible.length)}
            </p>
          )}

          {products.error || rooms.error ? (
            <ErrorState />
          ) : !visible ? (
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <EmptyState text={query.trim() ? t.search.noResults(query.trim()) : t.showroom.empty} />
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
    </>
  )
}
