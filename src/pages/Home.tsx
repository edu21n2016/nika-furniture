import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { GlassHover } from '../components/GlassHover'
import { HeroSlider } from '../components/HeroSlider'
import { Img } from '../components/Img'
import { PhotoCaption } from '../components/PhotoCaption'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { ProductGlass } from '../components/ProductGlass'
import { SectionHeading } from '../components/SectionHeading'
import { CardSkeletons, ErrorState } from '../components/States'
import { WoodSign } from '../components/wood/WoodSign'
import { mapEmbed, mapLink, site } from '../config/site'
import { getHeroSlides, getProducts, getRooms } from '../data/api'
import type { Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

function Rooms({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t, pick } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  return (
    <section className="section">
      <div className="container-site">
        <SectionHeading title={t.home.roomsTitle} />
        <div ref={ref} className="reveal grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {rooms.map((room) => (
            <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="group block">
              <div className="relative">
                <div className="media-frame media-zoom arch-sm aspect-[4/5]">
                  <Img photo={room.cover} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />
                  <GlassHover action={t.footer.explore}>
                    <p className="text-lg font-semibold leading-snug">{pick(room.tagline)}</p>
                  </GlassHover>
                </div>
                <PhotoCaption>
                  <h3 className="h-title text-lg transition-colors group-hover:text-accent sm:text-2xl">{pick(room.name)}</h3>
                </PhotoCaption>
              </div>
              <p className="mt-1 text-[15px] text-ink-muted">{t.common.pieces(products.filter((product) => product.room === room.slug).length)}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Featured({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t, pick } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  const [lead, ...rest] = products.filter((product) => product.featured).slice(0, 5)
  if (!lead) return null
  const roomOf = (product: Product) => rooms.find((room) => room.slug === product.room)
  return (
    <section className="section on-mist">
      <div className="container-site">
        <SectionHeading
          title={t.home.signatureTitle}
          lead={t.home.signatureLead}
          action={
            <Link to="/showroom" className="btn btn-outline">
              {t.home.viewAll} <ArrowRight size={18} />
            </Link>
          }
        />
        <div ref={ref} className="reveal grid gap-x-6 gap-y-10 lg:grid-cols-2">
          <Link to={`/showroom/${lead.slug}`} className="group flex flex-col">
            <div className="relative lg:flex lg:flex-1">
              <div className="media-frame media-zoom aspect-[4/5] lg:aspect-auto lg:flex-1">
                <Img photo={lead.photos[0]} alt={pick(lead.name)} sizes="(min-width: 1024px) 50vw, 100vw" className="lg:absolute lg:inset-0" />
                <ProductGlass product={lead} />
                <ProductBadges product={lead} />
              </div>
              <PhotoCaption large>
                <h3 className="h-title text-2xl transition-colors group-hover:text-accent sm:text-4xl">{pick(lead.name)}</h3>
              </PhotoCaption>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-ink-muted">{pick(lead.summary)}</p>
              <Price product={lead} className="text-lg" />
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6">
            {rest.map((product) => (
              <ProductCard key={product.slug} product={product} room={roomOf(product)} sizes="(min-width: 1024px) 25vw, 50vw" />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function CustomOrder() {
  const { t } = useLanguage()
  return (
    <section className="container-site pt-16 sm:pt-20 lg:pt-28">
      <WoodSign>
        <h2 className="h-display carved text-3xl sm:text-4xl lg:text-6xl">{t.home.customTitle}</h2>
        <p className="lead mt-4 max-w-xl text-white/90">{t.home.customLead}</p>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {t.about.process.map((step, index) => (
            <li key={step.title}>
              <span className="carved text-5xl font-extrabold tabular-nums">{index + 1}</span>
              <h3 className="h-title mt-3 text-xl">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-white/90">{step.text}</p>
            </li>
          ))}
        </ol>
        <Link to="/contact" className="btn btn-primary mt-12">
          {t.home.customCta} <ArrowRight size={18} />
        </Link>
      </WoodSign>
    </section>
  )
}

/** Address, hours, contact buttons and map. Also closes the About page. */
export function VisitSection({ title, lead }: { title: string; lead: string }) {
  const { t, pick } = useLanguage()
  return (
    <section className="section">
      <div className="container-site grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="lg:py-6">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
          <p className="lead mt-4 max-w-xl">{lead}</p>
          <ul className="mt-8 space-y-4">
            <li className="flex gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-accent" />
              <a href={mapLink} target="_blank" rel="noreferrer" className="font-medium underline-offset-4 hover:underline">
                {pick(site.address)}
              </a>
            </li>
            <li className="flex gap-3">
              <Clock size={20} className="mt-0.5 shrink-0 text-accent" /> {pick(site.hours)}
            </li>
          </ul>
          <div className="mt-8">
            <ContactActions channels={['call', 'telegram', 'whatsapp']} />
          </div>
        </div>
        <iframe title={t.contactPage.visitTitle} src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full border-0 bg-mist-deep map lg:h-full lg:min-h-[440px]" />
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
      <div className="mx-auto w-full max-w-[1580px] px-3 pt-[96px] sm:px-5 lg:px-8 lg:pt-28">
        {hero.data?.length ? <HeroSlider photos={hero.data} /> : <div className="arch h-[calc(100svh-118px)] max-h-[654px] min-h-[554px] bg-mist-deep lg:aspect-video lg:h-auto lg:max-h-[calc(100svh-142px)]" />}
      </div>
      {rooms.error || products.error ? (
        <div className="container-site section">
          <ErrorState />
        </div>
      ) : rooms.data && products.data ? (
        <>
          <Rooms rooms={rooms.data} products={products.data} />
          <Featured products={products.data} rooms={rooms.data} />
        </>
      ) : (
        <div className="container-site section">
          <CardSkeletons count={4} className="grid grid-cols-2 gap-5 lg:grid-cols-4" />
        </div>
      )}
      <CustomOrder />
      <VisitSection title={t.home.visitTitle} lead={t.home.visitLead} />
    </>
  )
}
