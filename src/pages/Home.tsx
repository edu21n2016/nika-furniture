import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Img } from '../components/Img'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { ParticleText } from '../components/particles/ParticleText'
import { isIntroPlaying, onIntroDone, prefersReducedMotion } from '../components/particles/shared'
import { SectionHeading } from '../components/SectionHeading'
import { CardSkeletons, ErrorState } from '../components/States'
import { brandMedia } from '../config/media'
import { mapLink, site } from '../config/site'
import { getHeroSlides, getProducts, getRooms } from '../data/api'
import type { HeroSlide, Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

/** How long a photo slide stays up. Video slides last as long as the video. */
const PHOTO_MS = 7000

function Hero({ slides }: { slides: HeroSlide[] }) {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const [failedVideo, setFailedVideo] = useState<string | null>(null)
  const [videoProgress, setVideoProgress] = useState(0)
  // Hold the slideshow while the intro plays, so the first video starts from frame one.
  const [ready, setReady] = useState(() => !isIntroPlaying())
  const slide = slides[index]
  const playsVideo = Boolean(slide.video) && failedVideo !== slide.id

  useEffect(() => (ready ? undefined : onIntroDone(() => setReady(true))), [ready])

  const go = useCallback(
    (step: number) => {
      setVideoProgress(0)
      setIndex((current) => (current + step + slides.length) % slides.length)
    },
    [slides.length],
  )

  // Photos advance on a timer; a video advances when it ends.
  useEffect(() => {
    if (!ready || playsVideo || slides.length < 2) return undefined
    const timer = window.setTimeout(() => go(1), PHOTO_MS)
    return () => window.clearTimeout(timer)
  }, [index, ready, playsVideo, go, slides.length])

  const buttonClass = 'grid h-11 w-11 place-items-center rounded-ui border border-white/30 transition hover:border-brand hover:bg-brand'

  return (
    <section className="relative isolate flex h-[100svh] max-h-[980px] min-h-[640px] items-end overflow-hidden bg-ink text-white">
      {slides.map((item, i) => (
        <div key={item.id} aria-hidden={i !== index} className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${i === index ? 'opacity-100' : 'opacity-0'}`}>
          {i === index && ready && item.video && failedVideo !== item.id ? (
            <video
              src={item.video}
              poster={item.photo.src}
              autoPlay
              muted
              playsInline
              onTimeUpdate={(event) => {
                const video = event.currentTarget
                if (video.duration) setVideoProgress(video.currentTime / video.duration)
              }}
              onEnded={() => go(1)}
              onError={() => setFailedVideo(item.id)}
              className="h-full w-full object-cover"
            />
          ) : (
            <Img photo={item.photo} alt="" eager={i === 0} className={`h-full w-full object-cover ${i === index ? 'animate-slow-zoom' : ''}`} />
          )}
        </div>
      ))}
      {/* Readability wash, strongest behind the text at bottom-left. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/80 via-ink/20 to-ink/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/45 to-transparent" />

      <div className="container-site pb-14 sm:pb-20">
        <div key={slide.id} className="max-w-3xl animate-fade-up">
          <p className="tracking-label text-[11px] font-semibold uppercase text-white/75">{pick(slide.eyebrow)}</p>
          {/* Brand colours in the headline: white first line, warm red second line —
              hovering either line swaps it to the other colour. */}
          <h1 className="mt-5 font-display text-[3.4rem] font-medium leading-[.92] tracking-[-.02em] sm:text-7xl lg:text-[6.5rem]">
            <span className="inline-block text-white transition-colors duration-300 hover:text-brand-light">{pick(slide.title)}</span>
            <br />
            <em className="inline-block font-normal text-brand-light transition-colors duration-300 hover:text-white">{pick(slide.accent)}</em>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/80 sm:text-base sm:leading-8">{pick(slide.copy)}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/showroom" className="btn btn-light group hover:bg-brand hover:text-white">
              {t.home.heroShowroom} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/videos" className="btn btn-ghost-light hover:border-brand-light hover:bg-brand-light hover:text-white">
              {t.home.heroVideos}
            </Link>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-12 flex items-center gap-5 sm:absolute sm:bottom-20 sm:right-10 sm:mt-0">
            <button type="button" onClick={() => go(-1)} aria-label={t.common.previous} className={buttonClass}>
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
                {ready &&
                  (playsVideo ? (
                    <div className="h-full origin-left bg-brand-light" style={{ transform: `scaleX(${videoProgress})` }} />
                  ) : (
                    <div key={index} className="hero-progress h-full bg-white" style={{ ['--duration' as string]: `${PHOTO_MS}ms` }} />
                  ))}
              </div>
            </div>
            <button type="button" onClick={() => go(1)} aria-label={t.common.next} className={buttonClass}>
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
    <section className="section bg-sand/40">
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
              <ProductBadges product={lead} className="absolute left-5 top-5" />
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

/**
 * New Arrivals: a rail that glides on its own. It is a real scroll container, so
 * visitors can also swipe or drag it; the auto-glide pauses while they do (and while
 * the pointer or keyboard focus is on it) and picks up again afterwards. The list is
 * rendered twice so the loop never shows an end.
 */
function NewArrivals({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t, pick } = useLanguage()
  const railRef = useRef<HTMLDivElement>(null)
  const arrivals = products.filter((product) => product.newArrival)

  useEffect(() => {
    const rail = railRef.current
    if (!rail || prefersReducedMotion()) return undefined
    const SPEED = 38 // px per second
    let position = rail.scrollLeft
    let paused = false
    let last = 0
    let frame = 0
    let resume = 0

    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      const delta = last ? Math.min(time - last, 50) : 16
      last = time
      if (paused || document.hidden) return
      const half = rail.scrollWidth / 2
      position += (SPEED * delta) / 1000
      if (position >= half) position -= half
      rail.scrollLeft = position
    }
    const pause = () => {
      window.clearTimeout(resume)
      paused = true
    }
    const resumeSoon = (delay = 1800) => {
      window.clearTimeout(resume)
      resume = window.setTimeout(() => {
        position = rail.scrollLeft
        paused = false
      }, delay)
    }
    // When the visitor scrolls by hand, keep the loop seamless in both directions.
    const onScroll = () => {
      if (!paused) return
      const half = rail.scrollWidth / 2
      if (rail.scrollLeft <= 0) rail.scrollLeft += half
      else if (rail.scrollLeft >= half * 1.5) rail.scrollLeft -= half
      position = rail.scrollLeft
    }
    const onLeave = () => resumeSoon(400)
    const onTouchEnd = () => resumeSoon()
    const onFocusOut = () => resumeSoon()

    rail.addEventListener('pointerenter', pause)
    rail.addEventListener('pointerleave', onLeave)
    rail.addEventListener('touchstart', pause, { passive: true })
    rail.addEventListener('touchend', onTouchEnd)
    rail.addEventListener('focusin', pause)
    rail.addEventListener('focusout', onFocusOut)
    rail.addEventListener('scroll', onScroll, { passive: true })
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(resume)
      rail.removeEventListener('pointerenter', pause)
      rail.removeEventListener('pointerleave', onLeave)
      rail.removeEventListener('touchstart', pause)
      rail.removeEventListener('touchend', onTouchEnd)
      rail.removeEventListener('focusin', pause)
      rail.removeEventListener('focusout', onFocusOut)
      rail.removeEventListener('scroll', onScroll)
    }
  }, [arrivals.length])

  if (!arrivals.length) return null
  return (
    <section className="section overflow-hidden">
      <div className="container-site">
        <SectionHeading
          kicker={t.home.arrivalsKicker}
          title={t.home.arrivalsTitle}
          lead={t.home.arrivalsLead}
          action={
            <Link to="/showroom" className="btn btn-outline">
              {t.home.viewAll} <ArrowRight size={16} />
            </Link>
          }
        />
      </div>
      <div ref={railRef} className="flex overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 gap-5 pl-5">
            {arrivals.map((product) => (
              <Link key={product.slug} to={`/showroom/${product.slug}`} tabIndex={copy === 1 ? -1 : undefined} className="group block w-[72vw] shrink-0 sm:w-[300px] lg:w-[340px]">
                <div className="media-frame media-zoom aspect-[4/5]">
                  <Img photo={product.photos[0]} alt={copy === 1 ? '' : pick(product.name)} sizes="340px" />
                  <ProductBadges product={product} />
                </div>
                <p className="kicker mt-4 text-[10px]">{pick(rooms.find((room) => room.slug === product.room)?.name)}</p>
                <h3 className="mt-1.5 font-display text-2xl leading-tight text-ink transition-colors group-hover:text-brand">{pick(product.name)}</h3>
                <p className="mt-1 line-clamp-1 text-sm text-ink-muted">{pick(product.summary)}</p>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

/** About ANIKA as a bento grid: workshop film, story card, years, solid-wood detail. */
function Story() {
  const { t } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  const years = new Date().getFullYear() - site.foundedYear
  const reduced = typeof window !== 'undefined' && prefersReducedMotion()
  return (
    <section className="section">
      <div ref={ref} className="container-site reveal grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="media-frame relative min-h-[380px] lg:col-span-7 lg:row-span-2 lg:min-h-[640px]">
          {reduced ? (
            <Img photo={brandMedia.story} alt="" sizes="(min-width: 1024px) 58vw, 100vw" />
          ) : (
            <video src={brandMedia.storyVideo} poster={brandMedia.story.src} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
          <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-ui bg-white/90 px-3.5 py-2 text-xs font-medium text-ink backdrop-blur">
            <MapPin size={14} className="text-brand" /> {t.home.since(site.foundedYear)}
          </span>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-ink/[.07] bg-white/85 p-8 shadow-card backdrop-blur sm:p-10 lg:col-span-5">
          <div>
            <p className="kicker">{t.home.storyKicker}</p>
            <div className="mt-4">
              <ParticleText text={t.home.storyTitle} className="h-display text-4xl sm:text-5xl" />
            </div>
            <p className="lead mt-6">{t.home.storyBody}</p>
          </div>
          <Link to="/about" className="btn btn-primary mt-8 self-start">
            {t.home.storyCta} <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-5 lg:gap-5">
          <div className="flex min-h-[200px] flex-col justify-between rounded-lg bg-brand p-6 text-white">
            <span className="font-display text-6xl font-medium leading-none">{years}+</span>
            <span className="text-sm text-white/85">{t.home.stats.years}</span>
          </div>
          <div className="media-frame relative min-h-[200px]">
            <Img photo={brandMedia.aboutDetail} alt="" sizes="(min-width: 1024px) 20vw, 50vw" />
            <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-ink/75 to-ink/10 p-6 text-white">
              <span className="font-display text-6xl font-medium leading-none">100%</span>
              <span className="text-sm text-white/90">{t.home.stats.solid}</span>
            </div>
          </div>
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
        <div ref={ref} className="reveal relative isolate flex min-h-[460px] items-center overflow-hidden rounded-lg bg-ink px-6 py-14 text-white sm:px-12 sm:py-20 lg:min-h-[540px] lg:px-20">
          <Img photo={brandMedia.visit} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          {/* Dark only where the text sits, so the room in the photograph stays visible. */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/55 to-ink/15 lg:bg-gradient-to-r lg:from-ink/85 lg:via-ink/45 lg:to-transparent" />
          <div className="max-w-2xl">
            <p className="kicker text-wood-light">{t.home.visitKicker}</p>
            <h2 className="h-display mt-4 text-4xl text-white sm:text-5xl lg:text-6xl">{title}</h2>
            <p className="mt-6 max-w-xl text-[15px] leading-7 text-white/85 sm:text-base sm:leading-8">{lead}</p>
            <div className="mt-10">
              <ContactActions dark channels={['call', 'telegram', 'whatsapp']} />
            </div>
            <a href={mapLink} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 text-sm text-white/80 underline-offset-4 transition hover:text-white hover:underline">
              <MapPin size={15} /> {pick(site.address)} · {pick(site.hours)}
            </a>
          </div>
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
      {hero.data?.length ? <Hero slides={hero.data} /> : <div className="h-[100svh] max-h-[980px] min-h-[640px] bg-ink" />}
      {rooms.error || products.error ? (
        <div className="container-site section">
          <ErrorState />
        </div>
      ) : rooms.data && products.data ? (
        <>
          <Rooms rooms={rooms.data} products={products.data} />
          <Signature products={products.data} rooms={rooms.data} />
          <NewArrivals products={products.data} rooms={rooms.data} />
        </>
      ) : (
        <div className="container-site section">
          <CardSkeletons count={4} className="grid grid-cols-2 gap-5 lg:grid-cols-4" />
        </div>
      )}
      <Story />
      <VisitBand title={t.home.visitTitle} lead={t.home.visitLead} />
    </>
  )
}
