import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { Img } from '../components/Img'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { SectionHeading } from '../components/SectionHeading'
import { CardSkeletons, ErrorState } from '../components/States'
import { mapEmbed, mapLink, site } from '../config/site'
import { getHero, getProducts, getRooms } from '../data/api'
import type { Hero as HeroData, Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

/**
 * One photo with the logo's arch, and a white arched panel cut into its corner for
 * the headline. The text never sits on the photo, so any photo the shop uploads works.
 */
function Hero({ hero }: { hero?: HeroData }) {
  const { t, pick } = useLanguage()
  return (
    <section className="container-site pt-[88px] lg:pt-24">
      <div className="relative lg:h-[calc(100svh-7.5rem)] lg:max-h-[820px] lg:min-h-[560px]">
        <div className="media-frame arch aspect-[4/3] sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto">
          {hero && <Img photo={hero.photo} alt="" eager />}
        </div>
        <div className="arch-sm relative -mt-14 mr-8 min-h-[260px] bg-white pt-8 sm:mr-24 sm:pr-10 lg:absolute lg:bottom-0 lg:left-0 lg:mr-0 lg:mt-0 lg:w-[min(620px,52%)] lg:pr-14 lg:pt-12">
          {hero && (
            <div className="animate-fade-up">
              <h1 className="h-display text-[2.5rem] sm:text-6xl xl:text-7xl">{pick(hero.title)}</h1>
              <p className="lead mt-5 max-w-md">{pick(hero.lead)}</p>
              <div className="mt-7 flex flex-wrap gap-3 lg:pb-2">
                <Link to="/showroom" className="btn btn-primary">
                  {t.home.heroShowroom} <ArrowRight size={18} />
                </Link>
                <Link to="/contact" className="btn btn-outline">
                  {t.nav.cta}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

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
              <div className="media-frame media-zoom arch-sm aspect-[4/5]">
                <Img photo={room.cover} alt="" sizes="(min-width: 1024px) 25vw, 50vw" />
              </div>
              <h3 className="h-title mt-4 text-lg transition-colors group-hover:text-brand sm:text-xl">{pick(room.name)}</h3>
              <p className="mt-0.5 text-sm text-ink-muted">{t.common.pieces(products.filter((product) => product.room === room.slug).length)}</p>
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
    <section className="section bg-mist">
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
            <div className="media-frame media-zoom aspect-[4/5] lg:aspect-auto lg:flex-1">
              <Img photo={lead.photos[0]} alt={pick(lead.name)} sizes="(min-width: 1024px) 50vw, 100vw" className="lg:absolute lg:inset-0" />
              <ProductBadges product={lead} />
            </div>
            <h3 className="h-title mt-5 text-2xl transition-colors group-hover:text-brand sm:text-3xl">{pick(lead.name)}</h3>
            <p className="mt-1 max-w-md text-ink-muted">{pick(lead.summary)}</p>
            <Price product={lead} className="mt-3 text-lg" />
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

function NewWork({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  // Pieces already shown as featured come last, so the page repeats itself as little as possible.
  const items = products
    .filter((product) => product.newArrival)
    .sort((a, b) => Number(a.featured ?? false) - Number(b.featured ?? false))
    .slice(0, 3)
  if (!items.length) return null
  return (
    <section className="section">
      <div className="container-site">
        <SectionHeading title={t.home.arrivalsTitle} lead={t.home.arrivalsLead} />
        <div ref={ref} className="reveal grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((product) => (
            <ProductCard key={product.slug} product={product} room={rooms.find((room) => room.slug === product.room)} />
          ))}
        </div>
      </div>
    </section>
  )
}

function CustomOrder() {
  const { t } = useLanguage()
  return (
    <section className="container-site">
      <div className="arch bg-mist px-6 py-14 sm:px-12 sm:py-20 lg:px-16">
        <h2 className="h-display max-w-2xl pr-10 text-3xl sm:text-4xl lg:text-5xl">{t.home.customTitle}</h2>
        <p className="lead mt-4 max-w-xl">{t.home.customLead}</p>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {t.about.process.map((step, index) => (
            <li key={step.title}>
              <span className="text-3xl font-bold tabular-nums text-brand">{index + 1}</span>
              <h3 className="h-title mt-3 text-xl">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
        <Link to="/contact" className="btn btn-primary mt-12">
          {t.home.customCta} <ArrowRight size={18} />
        </Link>
      </div>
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
          <h2 className="h-display text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
          <p className="lead mt-4 max-w-xl">{lead}</p>
          <ul className="mt-8 space-y-4">
            <li className="flex gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-brand" />
              <a href={mapLink} target="_blank" rel="noreferrer" className="font-medium underline-offset-4 hover:underline">
                {pick(site.address)}
              </a>
            </li>
            <li className="flex gap-3">
              <Clock size={20} className="mt-0.5 shrink-0 text-brand" /> {pick(site.hours)}
            </li>
          </ul>
          <div className="mt-8">
            <ContactActions channels={['call', 'telegram', 'whatsapp']} />
          </div>
        </div>
        <iframe title={t.contactPage.visitTitle} src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full border-0 bg-mist-deep grayscale lg:h-full lg:min-h-[440px]" />
      </div>
    </section>
  )
}

export function Home() {
  const { t } = useLanguage()
  usePageMeta()
  const hero = useApi(getHero)
  const rooms = useApi(getRooms)
  const products = useApi(() => getProducts())

  return (
    <>
      <Hero hero={hero.data} />
      {rooms.error || products.error ? (
        <div className="container-site section">
          <ErrorState />
        </div>
      ) : rooms.data && products.data ? (
        <>
          <Rooms rooms={rooms.data} products={products.data} />
          <Featured products={products.data} rooms={rooms.data} />
          <NewWork products={products.data} rooms={rooms.data} />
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
