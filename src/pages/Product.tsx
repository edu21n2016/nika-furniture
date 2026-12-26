import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronRight, Expand, Play } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Dialog } from '../components/Dialog'
import { Img } from '../components/Img'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { SectionHeading } from '../components/SectionHeading'
import { ShareButton } from '../components/ShareButton'
import { ErrorState } from '../components/States'
import { WoodFrame } from '../components/wood/WoodFrame'
import { WoodSample } from '../components/WoodSample'
import { site } from '../config/site'
import { getProduct, getProducts, getRooms } from '../data/api'
import type { Product as ProductType, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'
import { ratioOf } from '../lib/photoRows'

type Slide = { type: 'photo'; index: number } | { type: 'video' }

function Gallery({ product }: { product: ProductType }) {
  const { t, pick } = useLanguage()
  const name = pick(product.name)
  const slides: Slide[] = [...product.photos.map((_, index) => ({ type: 'photo' as const, index })), ...(product.video ? [{ type: 'video' as const }] : [])]
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const current = slides[active]
  const step = (delta: number) => setActive((value) => (value + delta + slides.length) % slides.length)

  const photo = product.photos[current.type === 'photo' ? current.index : 0]
  // A tall photo is shown whole, with a soft copy of itself filling the sides.
  const tall = ratioOf(photo) < 1.15
  const touchX = useRef<number | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  // Keep the chosen small photo in view when there are many.
  useEffect(() => {
    const strip = stripRef.current
    const thumb = strip?.children[active] as HTMLElement | undefined
    if (strip && thumb) strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' })
  }, [active])

  return (
    <div className="min-w-0">
      <WoodFrame>
        <div
          className="media-frame group relative aspect-[5/4] sm:max-lg:aspect-[3/2] flat:!max-h-[calc(100svh-170px)] flat:w-full lg:max-h-[clamp(22rem,calc(100svh-15.5rem),46rem)] lg:w-full"
          tabIndex={slides.length > 1 ? 0 : undefined}
          aria-roledescription="carousel"
          aria-label={name}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') step(-1)
            if (event.key === 'ArrowRight') step(1)
          }}
          onTouchStart={(event) => {
            touchX.current = event.touches.length === 1 ? event.touches[0].clientX : null
          }}
          onTouchEnd={(event) => {
            const moved = touchX.current === null ? 0 : event.changedTouches[0].clientX - touchX.current
            touchX.current = null
            if (slides.length > 1 && current.type === 'photo' && Math.abs(moved) > 50) step(moved < 0 ? 1 : -1)
          }}
        >
          {current.type === 'video' && product.video ? (
            <video src={product.video.src} poster={product.video.poster?.src ?? product.photos[0]?.src} controls playsInline preload="metadata" className="bg-black !object-contain" />
          ) : (
            <>
              {tall && <img src={photo.srcSm ?? photo.src} alt="" aria-hidden="true" className="absolute inset-0 scale-110 opacity-70 blur-xl" />}
              <Img key={active} photo={photo} alt={`${name} — ${t.product.photo(active + 1, slides.length)}`} eager sizes="(min-width: 1024px) 55vw, 100vw" className={`relative animate-fade-in ${tall ? '!object-contain' : ''}`} />
              <button type="button" onClick={() => setZoomed(true)} aria-label={t.product.zoom} className="btn-icon absolute left-3 top-3 bg-card hover:bg-brand hover:text-white">
                <Expand size={16} />
              </button>
            </>
          )}
          {slides.length > 1 && (
            <div className={`absolute right-3 flex items-center gap-2 ${current.type === 'video' ? 'bottom-16' : 'bottom-3'}`}>
              <button type="button" onClick={() => step(-1)} aria-label={t.common.previous} className="btn-icon bg-card hover:bg-brand hover:text-white">
                <ArrowLeft size={18} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t.common.next} className="btn-icon bg-card hover:bg-brand hover:text-white">
                <ArrowRight size={18} />
              </button>
            </div>
          )}
          {slides.length > 1 && current.type === 'photo' && (
            <p aria-hidden="true" className="absolute bottom-3 left-3 rounded-ui bg-night/70 px-3 py-1.5 text-sm font-semibold tabular-nums text-white">
              {active + 1} / {slides.length}
            </p>
          )}
        </div>
      </WoodFrame>

      {/* One line that scrolls sideways, however many photos there are. */}
      {slides.length > 1 && (
        <div ref={stripRef} className="relative mt-2 flex gap-2.5 overflow-x-auto p-1 [scrollbar-width:thin] sm:mt-3">
          {slides.map((slide, index) => (
            <button
              key={slide.type === 'photo' ? slide.index : 'video'}
              type="button"
              onClick={() => setActive(index)}
              aria-label={slide.type === 'video' ? t.product.video : t.product.photo(index + 1, slides.length)}
              aria-current={index === active}
              className={`media-frame relative h-14 w-14 shrink-0 ring-offset-2 ring-offset-page transition sm:h-20 sm:w-20 ${index === active ? 'ring-2 ring-accent' : 'opacity-70 hover:opacity-100'}`}
            >
              <Img photo={slide.type === 'photo' ? product.photos[slide.index] : product.video?.poster ?? product.photos[0]} alt="" sizes="120px" />
              {slide.type === 'video' && (
                <span className="absolute inset-0 grid place-items-center bg-night/40 text-white">
                  <Play size={18} fill="currentColor" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {zoomed && current.type === 'photo' && (
        <Dialog label={name} onClose={() => setZoomed(false)}>
          <img src={product.photos[current.index].src} alt={name} className="mx-auto max-h-[calc(100svh-128px)] w-auto object-contain" />
        </Dialog>
      )}
    </div>
  )
}

function Details({ product, room }: { product: ProductType; room?: Room }) {
  const { t, pick } = useLanguage()
  const name = pick(product.name)
  const url = `${site.url}/showroom/${product.slug}`

  return (
    <div className="min-w-0 lg:max-xl:sticky lg:top-28">
      <div className="flex items-start justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex min-h-11 flex-wrap items-center gap-1.5 text-sm text-ink-muted">
          <Link to="/showroom" className="-my-3 py-3 transition hover:text-ink">
            {t.product.breadcrumb}
          </Link>
          {room && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to={`/showroom?room=${room.slug}`} className="-my-3 py-3 transition hover:text-ink">
                {pick(room.name)}
              </Link>
            </>
          )}
        </nav>
        <ShareButton name={name} url={url} />
      </div>

      <h1 className="h-display wood-text mt-3 text-3xl sm:text-5xl lg:mt-5">{name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-5">
        <Price product={product} className="text-2xl sm:text-3xl" />
        <div className="flex flex-wrap items-center gap-2">
          <ProductBadges product={product} onPhoto={false} />
          {product.madeToOrder && <span className="tag bg-mist text-ink">{t.common.madeToOrder}</span>}
        </div>
      </div>

      {/* Phones and tablets have the same buttons in a bar at the bottom of the screen. */}
      <div className="mt-7 hidden lg:block">
        <h2 className="h-title mb-3 text-lg">{t.product.askTitle}</h2>
        <ContactActions message={t.contact.productMessage(name, url)} subject={name} channels={['call', 'telegram', 'whatsapp', 'email']} />
      </div>

      <p className="lead mt-5 sm:mt-7">{pick(product.description)}</p>
      {product.offer && <p className="mt-5 rounded-ui bg-brand-soft px-4 py-3 text-sm text-accent">{product.priceBirr ? t.product.offerNote(product.offer.percent) : t.product.offerNoteNoPrice}</p>}
    </div>
  )
}

export function Product() {
  const { slug = '' } = useParams()
  const { t, pick } = useLanguage()
  const product = useApi(() => getProduct(slug), [slug])
  const rooms = useApi(getRooms)
  const all = useApi(() => getProducts())

  const item = product.data
  const room = item ? rooms.data?.find((entry) => entry.slug === item.room) : undefined
  // Pieces from the same room first, then others, so the row is always full.
  const others = item ? (all.data ?? []).filter((entry) => entry.slug !== item.slug) : []
  const sameRoom = others.filter((entry) => entry.room === item?.room)
  const related = [...sameRoom, ...others.filter((entry) => entry.room !== item?.room)].slice(0, 3)
  usePageMeta(item ? pick(item.name) : product.loading ? undefined : t.meta.notFound, item ? pick(item.summary) : undefined)

  if (product.error) {
    return (
      <div className="container-site pb-24 pt-40">
        <ErrorState />
      </div>
    )
  }

  if (product.loading && !item) {
    return (
      <div className="container-site grid gap-10 pb-24 pt-28 lg:grid-cols-[1.15fr_1fr] lg:gap-16" aria-busy="true">
        <div className="skeleton aspect-[4/5]" />
        <div className="space-y-4 pt-10">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-14 w-3/4" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="container-site pb-28 pt-40 text-center">
        <p className="label">404</p>
        <h1 className="h-display mx-auto mt-5 max-w-2xl text-5xl">{t.product.notFoundTitle}</h1>
        <p className="lead mx-auto mt-5 max-w-lg">{t.product.notFoundLead}</p>
        <Link to="/showroom" className="btn btn-primary mt-8">
          {t.product.backToShowroom} <ArrowRight size={16} />
        </Link>
      </div>
    )
  }

  const name = pick(item.name)
  return (
    <>
      {/* The wood sample stands under the photos on small laptops and sideways phones, and under the words on wide screens, so no side is empty. */}
      <article className="container-site grid flat:!grid-cols-2 flat:gap-x-6 xl:grid-rows-[auto_1fr] gap-x-10 gap-y-4 pb-16 pt-[84px] sm:gap-y-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-x-12 lg:pb-24 lg:pt-24 xl:gap-x-16">
        <div className="min-w-0 xl:row-span-2">
          <Gallery key={item.slug} product={item} />
        </div>
        <div className="min-w-0 flat:row-span-2 lg:row-span-2 xl:row-span-1">
          <Details product={item} room={room} />
        </div>
        <div>
          <WoodSample product={item} />
        </div>
      </article>

      {related.length > 0 && room && (
        <section className="section on-mist">
          <div className="container-site">
            <SectionHeading
              title={sameRoom.length >= 3 ? t.product.related(pick(room.name)) : t.product.alsoLike}
              action={
                <Link to={sameRoom.length >= 3 ? `/showroom?room=${room.slug}` : '/showroom'} className="btn btn-outline">
                  {t.home.viewAll} <ArrowRight size={16} />
                </Link>
              }
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-8 max-lg:[&>:nth-child(3)]:hidden">
              {related.map((entry) => (
                <ProductCard key={entry.slug} product={entry} room={rooms.data?.find((other) => other.slug === entry.room)} sizes="(min-width: 1024px) 33vw, 50vw" />
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-card px-4 py-3 lg:hidden">
        <ContactActions variant="bar" message={t.contact.productMessage(name, `${site.url}/showroom/${item.slug}`)} channels={['call', 'telegram', 'whatsapp']} />
      </div>
    </>
  )
}
