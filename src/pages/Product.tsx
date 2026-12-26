import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronRight, Expand, Play } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Dialog } from '../components/Dialog'
import { Img } from '../components/Img'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { SectionHeading } from '../components/SectionHeading'
import { ErrorState } from '../components/States'
import { site } from '../config/site'
import { getProduct, getProducts, getRooms } from '../data/api'
import type { Product as ProductType, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

type Slide = { type: 'photo'; index: number } | { type: 'video' }

function Gallery({ product }: { product: ProductType }) {
  const { t, pick } = useLanguage()
  const name = pick(product.name)
  const slides: Slide[] = [...product.photos.map((_, index) => ({ type: 'photo' as const, index })), ...(product.video ? [{ type: 'video' as const }] : [])]
  const [active, setActive] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const current = slides[active]
  const step = (delta: number) => setActive((value) => (value + delta + slides.length) % slides.length)

  return (
    <div>
      <div
        className="media-frame group relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-auto lg:h-[clamp(24rem,calc(100svh-14.5rem),50rem)]"
        tabIndex={slides.length > 1 ? 0 : undefined}
        aria-roledescription="carousel"
        aria-label={name}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') step(-1)
          if (event.key === 'ArrowRight') step(1)
        }}
      >
        {current.type === 'video' && product.video ? (
          <video src={product.video.src} poster={product.video.poster?.src ?? product.photos[0]?.src} controls playsInline preload="metadata" className="bg-black object-contain" />
        ) : (
          <>
            <Img key={active} photo={product.photos[current.type === 'photo' ? current.index : 0]} alt={`${name} — ${t.product.photo(active + 1, slides.length)}`} eager sizes="(min-width: 1024px) 55vw, 100vw" className="animate-fade-in" />
            <button type="button" onClick={() => setZoomed(true)} aria-label={t.product.zoom} className="btn-icon absolute right-3 top-3 bg-card hover:bg-mist-deep">
              <Expand size={16} />
            </button>
          </>
        )}
        {slides.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label={t.common.previous} className="btn-icon absolute bottom-3 right-[3.75rem] bg-card hover:bg-mist-deep">
              <ArrowLeft size={18} />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={t.common.next} className="btn-icon absolute bottom-3 right-3 bg-card hover:bg-mist-deep">
              <ArrowRight size={18} />
            </button>
          </>
        )}
      </div>

      {slides.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-3 lg:flex">
          {slides.map((slide, index) => (
            <button
              key={slide.type === 'photo' ? slide.index : 'video'}
              type="button"
              onClick={() => setActive(index)}
              aria-label={slide.type === 'video' ? t.product.video : t.product.photo(index + 1, slides.length)}
              aria-current={index === active}
              className={`media-frame relative aspect-square lg:h-20 ring-offset-2 ring-offset-page transition ${index === active ? 'ring-2 ring-accent' : 'opacity-70 hover:opacity-100'}`}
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
  const rows: Array<[string, string]> = [
    [t.product.material, pick(product.material)],
    [t.product.dimensions, pick(product.dimensions)],
    [t.product.finish, pick(product.finish)],
    [t.product.madeIn, t.product.madeInValue],
  ]
  const url = `${site.url}/showroom/${product.slug}`

  return (
    <div className="lg:sticky lg:top-28">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
        <Link to="/showroom" className="-my-3 py-3 transition hover:text-ink">
          {t.product.breadcrumb}
        </Link>
        {room && (
          <>
            <ChevronRight size={14} />
            <Link to={`/showroom?room=${room.slug}`} className="-my-3 py-3 transition hover:text-ink">
              {pick(room.name)}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <ProductBadges product={product} onPhoto={false} />
        {product.madeToOrder && <span className="tag bg-mist text-ink">{t.common.madeToOrder}</span>}
      </div>
      <h1 className="h-display mt-4 text-4xl sm:text-5xl">{name}</h1>
      <Price product={product} className="mt-4 text-2xl" />
      <p className="lead mt-6">{pick(product.description)}</p>

      <dl className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3.5 text-sm">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="text-right font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {product.madeToOrder && <p className="mt-4 text-sm text-ink-muted">{t.product.madeToOrderNote}</p>}
      {product.offer && <p className="mt-4 rounded-ui bg-brand-soft px-4 py-3 text-sm text-accent">{t.product.offerNote(product.offer.percent)}</p>}

      <div className="mt-10 bg-mist p-6 sm:p-8">
        <h2 className="h-title text-2xl">{t.product.askTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">{t.product.askLead}</p>
        <div className="mt-6">
          <ContactActions message={t.contact.productMessage(name, url)} subject={name} channels={['call', 'telegram', 'whatsapp', 'email']} />
        </div>
      </div>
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
      <article className="container-site grid gap-10 pb-20 pt-24 sm:pt-28 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-28">
        <Gallery key={item.slug} product={item} />
        <Details product={item} room={room} />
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
