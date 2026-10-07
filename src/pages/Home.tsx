import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Img } from '../components/Img'
import { ProductCard } from '../components/ProductCard'
import { SectionHeading } from '../components/SectionHeading'
import { CardSkeletons, ErrorState } from '../components/States'
import { VideoCard } from '../components/VideoCard'
import { brandMedia } from '../config/media'
import { mapLink, site } from '../config/site'
import { getHeroSlides, getProducts, getRooms, getVideos } from '../data/api'
import type { HeroSlide, Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

const SLIDE_MS = 7000

function Hero({ slides }: { slides: HeroSlide[] }) {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const [failedVideo, setFailedVideo] = useState<string | null>(null)
  const slide = slides[index]
  const playsVideo = Boolean(slide.video) && failedVideo !== slide.id

  const go = useCallback((step: number) => setIndex((current) => (current + step + slides.length) % slides.length), [slides.length])

  // Photos advance on a timer; a video advances when it ends.
  useEffect(() => {
    if (playsVideo || slides.length < 2) return undefined
    const timer = window.setTimeout(() => go(1), SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [index, playsVideo, go, slides.length])

  return (
    <section className="relative isolate flex min-h-[640px] items-end overflow-hidden bg-ink text-white h-[100svh] max-h-[960px]">
      {slides.map((item, i) => (
        <div key={item.id} aria-hidden={i !== index} className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}>
          {i === index && item.video && failedVideo !== item.id ? (
            <video
              src={item.video}
              poster={item.photo.src}
              autoPlay
              muted
              playsInline
              onEnded={() => go(1)}
              onError={() => setFailedVideo(item.id)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Img photo={item.photo} alt="" eager={i === 0} className={`h-full w-full object-cover ${i === index ? 'animate-slow-zoom' : ''}`} />
          )}
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/50 to-transparent" />

      <div className="container-site pb-14 sm:pb-20">
        <div key={slide.id} className="max-w-3xl animate-fade-up">
          <p className="tracking-label text-[11px] font-semibold uppercase text-white/75">{pick(slide.eyebrow)}</p>
          <h1 className="mt-5 font-display text-[3.4rem] font-medium leading-[.92] tracking-[-.02em] sm:text-7xl lg:text-[6.5rem]">
            {pick(slide.title)}
            <br />
            <em className="font-normal text-wood-light">{pick(slide.accent)}</em>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/80 sm:text-base sm:leading-8">{pick(slide.copy)}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/showroom" className="btn btn-light">
              {t.home.heroShowroom} <ArrowRight size={16} />
            </Link>
            <Link to="/videos" className="btn btn-ghost-light">
              {t.home.heroVideos}
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-12 flex items-center gap-5 sm:absolute sm:bottom-20 sm:right-10 sm:mt-0 lg:right-10">
            <button type="button" onClick={() => go(-1)} aria-label={t.common.previous} className="grid h-11 w-11 place-items-center rounded-full border border-white/30 transition hover:bg-white hover:text-ink">
              <ArrowLeft size={18} />
            </button>
            <div className="w-28">
              <p className="text-xs tabular-nums text-white/80" aria-live="polite">
                <span className="sr-only">{t.home.slide(index + 1, slides.length)}</span>
                <span aria-hidden="true">
                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
              </p>
              <div className="mt-2 h-px overflow-hidden bg-white/25">
                {!playsVideo && <div key={index} className="hero-progress h-full bg-white" style={{ ['--duration' as string]: `${SLIDE_MS}ms` }} />}
              </div>
            </div>
            <button type="button" onClick={() => go(1)} aria-label={t.common.next} className="grid h-11 w-11 place-items-center rounded-full border border-white/30 transition hover:bg-white hover:text-ink">
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function Rooms({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t, pick } = useLanguage()
  return (
    <section className="section">
      <div className="container-site">
        <SectionHeading kicker={t.home.roomsKicker} title={t.home.roomsTitle} />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {rooms.map((room) => (
            <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="group relative block">
              <div className="media-frame media-zoom aspect-[3/4]">
                <Img photo={room.cover} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                <p className="text-xs text-white/70">{t.common.pieces(products.filter((product) => product.room === room.slug).length)}</p>
                <h3 className="mt-1 flex items-center justify-between gap-2 font-display text-2xl leading-tight sm:text-3xl">
                  {pick(room.name)}
                  <ArrowRight size={18} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                </h3>
                <p className="mt-1 hidden text-sm text-white/75 sm:block">{pick(room.tagline)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Signature({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t, pick } = useLanguage()
  const featured = products.filter((product) => product.featured).slice(0, 5)
  const [lead, ...rest] = featured
  if (!lead) return null
  return (
    <section className="section bg-sand/60">
      <div className="container-site">
        <SectionHeading
          kicker={t.home.signatureKicker}
          title={t.home.signatureTitle}
          lead={t.home.signatureLead}
          action={
            <Link to="/showroom" className="btn btn-outline">
              {t.home.viewAll} <ArrowRight size={16} />
            </Link>
          }
        />
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
          {/* Lead piece: one large photograph with its name over it. */}
          <Link to={`/showroom/${lead.slug}`} className="group relative block">
            <div className="media-frame media-zoom aspect-[4/5] lg:aspect-auto lg:h-full">
              <Img photo={lead.photos[0]} alt={pick(lead.name)} sizes="(min-width: 1024px) 50vw, 100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              {lead.tag && <span className="tag absolute left-5 top-5">{t.common.tag[lead.tag]}</span>}
            </div>
            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
              <p className="tracking-label text-[10px] font-semibold uppercase text-white/70">{pick(rooms.find((room) => room.slug === lead.room)?.name)}</p>
              <h3 className="mt-2 font-display text-3xl sm:text-4xl">{pick(lead.name)}</h3>
              <p className="mt-2 max-w-md text-sm text-white/80">{pick(lead.summary)}</p>
              <span className="link-arrow mt-5 text-white hover:text-white">
                {t.common.viewPiece} <ArrowRight size={14} />
              </span>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6">
            {rest.map((product) => (
              <ProductCard key={product.slug} product={product} room={rooms.find((room) => room.slug === product.room)} sizes="(min-width: 1024px) 25vw, 50vw" />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function VideoHighlights() {
  const { t } = useLanguage()
  const { data: videos } = useApi(() => getVideos())
  // One of each kind, so the strip shows the workshop, the showroom and a delivery.
  const picks = videos ? (['workshop', 'showroom', 'delivery'] as const).map((kind) => videos.find((video) => video.kind === kind)).filter((video) => video !== undefined) : []
  if (!picks.length) return null
  return (
    <section className="section">
      <div className="container-site">
        <SectionHeading
          kicker={t.home.videosKicker}
          title={t.home.videosTitle}
          lead={t.home.videosLead}
          action={
            <Link to="/videos" className="btn btn-outline">
              {t.home.allVideos} <ArrowRight size={16} />
            </Link>
          }
        />
      </div>
      {/* Swipeable strip on phones, three columns on desktop. */}
      <div className="container-site">
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {picks.map((video) => (
            <div key={video.id} className="w-[80%] shrink-0 snap-start sm:w-auto">
              <VideoCard video={video} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Story() {
  const { t } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  const years = new Date().getFullYear() - site.foundedYear
  const stats = [
    [`${years}+`, t.home.stats.years],
    ['100%', t.home.stats.solid],
    ['1:1', t.home.stats.custom],
  ]
  return (
    <section className="section bg-sand/60">
      <div ref={ref} className="container-site reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div className="media-frame aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]">
          <Img photo={brandMedia.story} alt="" sizes="(min-width: 1024px) 50vw, 100vw" />
        </div>
        <div>
          <p className="kicker">{t.home.storyKicker}</p>
          <h2 className="h-display mt-4 text-4xl sm:text-5xl lg:text-[3.5rem]">{t.home.storyTitle}</h2>
          <p className="lead mt-6">{t.home.storyBody}</p>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-ink/10 pt-8">
            {stats.map(([value, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-4xl font-medium text-brand sm:text-5xl">{value}</dd>
                <dd className="mt-2 text-xs leading-5 text-ink-muted sm:text-sm">{label}</dd>
              </div>
            ))}
          </dl>
          <Link to="/about" className="btn btn-outline mt-10">
            {t.home.storyCta} <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function VisitBand({ title, lead }: { title: string; lead: string }) {
  const { t, pick } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  return (
    <section className="section">
      <div className="container-site">
        <div ref={ref} className="reveal relative isolate overflow-hidden rounded-2xl bg-ink px-6 py-14 text-white sm:px-12 sm:py-20 lg:px-20">
          <Img photo={brandMedia.visit} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
          <p className="kicker text-wood-light">{t.home.visitKicker}</p>
          <h2 className="h-display mt-4 max-w-2xl text-4xl text-white sm:text-5xl lg:text-6xl">{title}</h2>
          <p className="mt-6 max-w-xl text-[15px] leading-7 text-white/75 sm:text-base sm:leading-8">{lead}</p>
          <div className="mt-10">
            <ContactActions dark channels={['call', 'telegram', 'whatsapp']} />
          </div>
          <a href={mapLink} target="_blank" rel="noreferrer" className="mt-8 inline-block text-sm text-white/70 underline-offset-4 transition hover:text-white hover:underline">
            {pick(site.address)} · {pick(site.hours)}
          </a>
        </div>
      </div>
    </section>
  )
}

export function Home() {
  const { t } = useLanguage()
  usePageMeta()
  const hero = useApi(getHeroSlides)
  const rooms = useApi(getRooms)
  const products = useApi(() => getProducts())

  return (
    <>
      {hero.data?.length ? <Hero slides={hero.data} /> : <div className="h-[100svh] max-h-[960px] min-h-[640px] bg-ink" />}
      {rooms.error || products.error ? (
        <div className="container-site section">
          <ErrorState />
        </div>
      ) : rooms.data && products.data ? (
        <>
          <Rooms rooms={rooms.data} products={products.data} />
          <Signature products={products.data} rooms={rooms.data} />
        </>
      ) : (
        <div className="container-site section">
          <CardSkeletons count={4} className="grid grid-cols-2 gap-5 lg:grid-cols-4" />
        </div>
      )}
      <VideoHighlights />
      <Story />
      <VisitBand title={t.home.visitTitle} lead={t.home.visitLead} />
    </>
  )
}
