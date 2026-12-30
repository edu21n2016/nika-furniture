import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronRight, Expand, Play } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Dialog } from '../components/Dialog'
import { Img, TONE } from '../components/Img'
import { NotMade } from '../components/NotMade'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { SectionHeading } from '../components/SectionHeading'
import { ShareButton } from '../components/ShareButton'
import { ErrorState } from '../components/States'
import { WoodFrame } from '../components/wood/WoodFrame'
import { WoodSample } from '../components/WoodSample'
import { getProduct, getProducts, getRooms } from '../data/api'
import type { Product as ProductType, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSite } from '../hooks/useSite'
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
  // The large view turns through the photos only, without the video at the end.
  const move = (delta: number) => (zoomed ? setActive((value) => (value + delta + product.photos.length) % product.photos.length) : step(delta))

  const photo = product.photos[current.type === 'photo' ? current.index : 0]
  // A tall or very wide photo is shown whole, with a soft copy of itself filling the rest.
  const odd = ratioOf(photo) < 1.15 || ratioOf(photo) > 1.7
  const touchX = useRef<number | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const swipe = {
    onTouchStart: (event: TouchEvent) => {
      touchX.current = event.touches.length === 1 ? event.touches[0].clientX : null
    },
    onTouchEnd: (event: TouchEvent) => {
      const moved = touchX.current === null ? 0 : event.changedTouches[0].clientX - touchX.current
      touchX.current = null
      if (Math.abs(moved) > 50) move(moved < 0 ? 1 : -1)
    },
  }

  // Keep the chosen small photo in view when there are many.
  useEffect(() => {
    const strip = stripRef.current
    const thumb = strip?.children[active] as HTMLElement | undefined
    if (strip && thumb) strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' })
  }, [active])

  return (
    <div
      className="min-w-0"
      // Also reached from the large view, which is inside this box. A video uses the arrow keys itself.
      onKeyDown={(event) => {
        if (slides.length < 2 || event.target instanceof HTMLVideoElement) return
        if (event.key === 'ArrowLeft') move(-1)
        if (event.key === 'ArrowRight') move(1)
      }}
    >
      <WoodFrame>
        <div
          className="media-frame group relative aspect-[5/4] max-[350px]:aspect-[3/2] sm:max-lg:aspect-[3/2] flat:!max-h-[calc(100svh-170px)] flat:w-full lg:max-h-[clamp(22rem,calc(100svh-18.75rem),46rem)] lg:w-full"
          tabIndex={slides.length > 1 ? 0 : undefined}
          aria-roledescription="carousel"
          aria-label={name}
          {...(current.type === 'photo' ? swipe : {})}
        >
          {current.type === 'video' && product.video ? (
            <video src={product.video.src} poster={product.video.poster?.src ?? product.photos[0]?.src} controls playsInline preload="metadata" className="bg-black !object-contain" />
          ) : (
            <>
              {odd && <img src={photo.srcSm ?? photo.src} alt="" aria-hidden="true" className={`absolute inset-0 scale-110 blur-xl ${photo.plain || photo.light ? '' : 'opacity-70'} ${photo.light ? TONE : ''}`} />}
              <Img key={active} photo={photo} alt={`${name} — ${t.product.photo(active + 1, slides.length)}`} eager sizes="(min-width: 1024px) 55vw, 100vw" className={`pointer-events-none relative animate-fade-in ${odd ? '!object-contain' : ''}`} />
              {/* The whole photo opens the large view; the small mark shows that it can. */}
              <button type="button" onClick={() => setZoomed(true)} aria-label={t.product.zoom} className="group/zoom absolute inset-0 cursor-zoom-in focus-visible:ring-inset focus-visible:ring-offset-0">
                <span aria-hidden="true" className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-ui bg-night/60 text-white transition-colors group-hover/zoom:bg-brand">
                  <Expand size={16} />
                </span>
              </button>
            </>
          )}
          {slides.length > 1 && (
            <div className={`absolute right-3 flex items-center gap-2 max-sm:hidden ${current.type === 'video' ? 'bottom-16' : 'bottom-3'}`}>
              <button type="button" onClick={() => step(-1)} aria-label={t.common.previous} className="btn-icon bg-card hover:bg-brand hover:text-white">
                <ArrowLeft size={18} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t.common.next} className="btn-icon bg-card hover:bg-brand hover:text-white">
                <ArrowRight size={18} />
              </button>
            </div>
          )}
          {slides.length > 1 && current.type === 'photo' && (
            <p aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 rounded-ui bg-night/60 px-3 py-1.5 text-sm font-semibold tabular-nums text-white">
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
              className={`media-frame relative h-14 min-w-14 max-w-48 flex-1 shrink-0 ring-offset-2 ring-offset-page transition sm:h-20 sm:min-w-28 xl:h-auto xl:aspect-[3/2] xl:min-w-32 ${index === active ? 'ring-2 ring-accent' : 'opacity-70 hover:opacity-100'}`}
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
          <div {...swipe}>
            <img key={active} src={product.photos[current.index].src} alt={`${name} — ${t.product.photo(active + 1, product.photos.length)}`} className="mx-auto max-h-[calc(100svh-190px)] w-auto animate-fade-in object-contain" />
            {product.photos.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-4 text-white">
                <button type="button" onClick={() => move(-1)} aria-label={t.common.previous} className="btn-icon bg-white text-night hover:bg-brand hover:text-white">
                  <ArrowLeft size={18} />
                </button>
                <span className="min-w-14 text-center font-semibold tabular-nums">
                  {active + 1} / {product.photos.length}
                </span>
                <button type="button" onClick={() => move(1)} aria-label={t.common.next} className="btn-icon bg-white text-night hover:bg-brand hover:text-white">
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  )
}

function Details({ product, room, preview }: { product: ProductType; room?: Room; preview: boolean }) {
  const { t, pick } = useLanguage()
  const site = useSite()
  const name = pick(product.name)
  const url = `${site.url}/showroom/${product.slug}`
  const saved = product.offer && product.priceBirr ? Math.round((product.priceBirr * product.offer.percent) / 100) : 0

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
        {!preview && <ShareButton name={name} url={url} />}
      </div>

      <h1 className="h-display wood-text mt-5 text-3xl sm:text-5xl lg:mt-8">{name}</h1>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-7">
        <Price product={product} className="text-2xl sm:text-3xl" />
        {product.tag && !product.offer && <span className="tag bg-mist text-ink">{t.common.tag[product.tag]}</span>}
      </div>
      {product.offer && <p className="mt-2 font-semibold text-accent">{saved ? t.product.youSave(t.common.price(saved.toLocaleString('en-US'))) : t.product.offerNoteNoPrice}</p>}

      <p className="lead mt-6 max-w-[34rem] sm:mt-8">{pick(product.description) || pick(product.summary)}</p>

      {/* Phones and tablets have the same buttons in a bar at the bottom of the screen. */}
      <div className="mt-10 hidden lg:block lg:max-xl:[&_.btn]:px-3.5">
        <h2 className="h-title mb-4 text-lg">{t.product.askTitle}</h2>
        <ContactActions message={t.contact.productMessage(name, url)} subject={name} channels={['call', 'telegram', 'whatsapp']} />
      </div>
    </div>
  )
}

/**
 * Beside the photos only what a visitor decides with; the wood and the sizes have their own strip below.
 * `preview`: the admin shows a piece that is not on the site yet.
 */
export function ProductArticle({ product, room, preview = false }: { product: ProductType; room?: Room; preview?: boolean }) {
  return (
    <article className="container-site grid flat:!grid-cols-2 flat:gap-x-6 gap-x-10 gap-y-8 pb-16 pt-[92px] sm:gap-y-10 lg:gap-y-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-x-12 lg:pb-20 lg:pt-[116px] xl:gap-x-20">
      <div className="min-w-0">
        <Gallery key={product.slug} product={product} />
      </div>
      <div className="min-w-0">
        <Details product={product} room={room} preview={preview} />
      </div>
      <div className="flat:col-span-2 lg:col-span-2">
        <WoodSample product={product} />
      </div>
    </article>
  )
}

export function Product() {
  const { slug = '' } = useParams()
  const { t, pick } = useLanguage()
  const site = useSite()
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
    return <NotMade title={t.product.notFoundTitle} lead={t.product.notFoundLead} />
  }

  const name = pick(item.name)
  const viewAll = (
    <Link to={sameRoom.length >= 3 ? `/showroom?room=${item.room}` : '/showroom'} className="btn btn-outline">
      {t.home.viewAll} <ArrowRight size={16} />
    </Link>
  )
  return (
    <>
      <ProductArticle product={item} room={room} />

      {related.length > 0 && room && (
        <section className="on-mist py-12 sm:py-16 lg:py-20">
          <div className="container-site">
            <SectionHeading
              title={sameRoom.length >= 3 ? t.product.related(pick(room.name)) : t.product.alsoLike}
              action={<div className="max-md:hidden">{viewAll}</div>}
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-8 max-lg:[&>:nth-child(3)]:hidden">
              {related.map((entry) => (
                <ProductCard key={entry.slug} product={entry} room={rooms.data?.find((other) => other.slug === entry.room)} sizes="(min-width: 1024px) 33vw, 50vw" />
              ))}
            </div>
            <p className="mt-9 text-center md:hidden">{viewAll}</p>
          </div>
        </section>
      )}

      {/* Outside the page's own layer, or the footer would cover it. */}
      {createPortal(
        <div className="bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-card px-4 py-3 lg:hidden">
          <ContactActions variant="bar" message={t.contact.productMessage(name, `${site.url}/showroom/${item.slug}`)} channels={['call', 'telegram', 'whatsapp']} />
        </div>,
        document.body,
      )}
    </>
  )
}
