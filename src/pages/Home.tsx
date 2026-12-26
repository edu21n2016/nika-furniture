import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin } from 'lucide-react'
import { ContactActions } from '../components/ContactActions'
import { HeroSlider } from '../components/HeroSlider'
import { Img } from '../components/Img'
import { PhotoCaption } from '../components/PhotoCaption'
import { Price } from '../components/Price'
import { ProductBadges } from '../components/ProductBadges'
import { ProductCard } from '../components/ProductCard'
import { ProductDetails, ProductDetailsLine } from '../components/ProductDetails'
import { RoomTv } from '../components/RoomTv'
import { CardSkeletons, ErrorState } from '../components/States'
import { WoodSign } from '../components/wood/WoodSign'
import { mapEmbed, mapLink, site } from '../config/site'
import { getHeroSlides, getProducts, getRooms } from '../data/api'
import type { Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

/** The rooms, four to a screen. */
function Rooms({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t } = useLanguage()
  const screens = Array.from({ length: Math.ceil(rooms.length / 4) }, (_, i) => rooms.slice(i * 4, i * 4 + 4))
  return (
    <section className="section overflow-x-clip">
      <div className="container-site">
        <div className="mx-auto mb-8 max-w-3xl text-center lg:mb-10">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{t.home.roomsTitle}</h2>
          <p className="lead mx-auto mt-4 max-w-2xl">{t.showroom.lead}</p>
        </div>
        <div className="space-y-12">
          {screens.map((group) => (
            <RoomTv key={group[0].slug} rooms={group} products={products} />
          ))}
        </div>
      </div>
    </section>
  )
}

/** Places beside the main piece on wide screens, by how many other pieces there are. */
const BOTH_ROWS = 'lg:row-span-2 lg:row-start-1'
const SIDE_PLACES: Record<number, string[]> = {
  1: [`lg:col-start-3 ${BOTH_ROWS}`],
  2: [`lg:col-start-1 ${BOTH_ROWS}`, `lg:col-start-3 ${BOTH_ROWS}`],
  3: ['lg:col-start-1 lg:row-start-1', `lg:col-start-3 ${BOTH_ROWS}`, 'lg:col-start-1 lg:row-start-2'],
  4: ['lg:col-start-1 lg:row-start-1', 'lg:col-start-3 lg:row-start-1', 'lg:col-start-1 lg:row-start-2', 'lg:col-start-3 lg:row-start-2'],
}
const LEAD_PLACES: Record<number, string> = { 0: 'lg:col-span-3', 1: 'lg:col-span-2 lg:col-start-1' }

/** The main piece under a picture lamp in the middle, with the others at both sides. */
function Featured({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t, pick } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  const [lead, ...rest] = products.filter((product) => product.featured).slice(0, 5)
  if (!lead) return null
  const roomOf = (product: Product) => rooms.find((room) => room.slug === product.room)
  return (
    <section className="section on-mist lamp-wall">
      <div className="container-site">
        <div className="mx-auto mb-14 max-w-3xl text-center lg:mb-20">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{t.home.signatureTitle}</h2>
          <p className="lead mt-4">{t.home.signatureLead}</p>
        </div>
        <div ref={ref} className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-[1fr_1.4fr_1fr] lg:grid-rows-[repeat(2,minmax(22rem,auto))] lg:gap-x-8">
          <Link to={`/showroom/${lead.slug}`} className={`group relative col-span-2 flex flex-col lg:row-span-2 lg:row-start-1 ${LEAD_PLACES[rest.length] ?? 'lg:col-span-1 lg:col-start-2'}`}>
            <span aria-hidden="true" className="picture-lamp" />
            <div className="relative lg:flex lg:flex-1">
              <div className="media-frame media-zoom aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto lg:flex-1">
                <Img photo={lead.photos[0]} alt={pick(lead.name)} sizes="(min-width: 1024px) 42vw, 100vw" className="lg:absolute lg:inset-0" />
                <span aria-hidden="true" className="lamp-light" />
                <ProductDetails product={lead} large />
                <ProductBadges product={lead} />
              </div>
              <PhotoCaption large>
                <h3 className="h-title text-2xl transition-colors group-hover:text-accent sm:text-3xl">{pick(lead.name)}</h3>
              </PhotoCaption>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="text-ink-muted">{pick(lead.summary)}</p>
              <Price product={lead} className="text-lg" />
            </div>
            <ProductDetailsLine product={lead} />
          </Link>
          {rest.map((product, index) => (
            <div key={product.slug} className={SIDE_PLACES[rest.length][index]}>
              <ProductCard product={product} room={roomOf(product)} fill sizes="(min-width: 1024px) 30vw, 50vw" />
            </div>
          ))}
        </div>
        <p className="mt-12 text-center">
          <Link to="/showroom" className="btn btn-outline">
            {t.home.viewAll} <ArrowRight size={18} />
          </Link>
        </p>
      </div>
    </section>
  )
}

function CustomOrder() {
  const { t } = useLanguage()
  return (
    <section className="container-site pb-8 pt-16 sm:pb-12 sm:pt-20 lg:pb-20 lg:pt-28">
      <WoodSign>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="h-display carved text-3xl sm:text-4xl lg:text-6xl">{t.home.customTitle}</h2>
            <p className="lead mt-4 max-w-xl text-white/90">{t.home.customLead}</p>
          </div>
          <Link to="/contact" className="btn btn-primary shrink-0 self-start lg:self-auto">
            {t.home.customCta} <ArrowRight size={18} />
          </Link>
        </div>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {t.about.process.map((step, index) => (
            <li key={step.title}>
              <span className="carved text-5xl font-extrabold tabular-nums">{index + 1}</span>
              <h3 className="h-title mt-3 text-xl">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-white/90">{step.text}</p>
            </li>
          ))}
        </ol>
      </WoodSign>
    </section>
  )
}

/** Address, hours, contact buttons and map. Also closes the About page. */
export function VisitSection({ title, lead }: { title: string; lead: string }) {
  const { t, pick } = useLanguage()
  return (
    <section className="section">
      <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div className="lg:py-6">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
          <p className="lead mt-4 max-w-xl">{lead}</p>
          <ul className="mt-8 space-y-4">
            <li className="flex gap-3">
              <MapPin size={20} className="mt-0.5 shrink-0 text-accent" />
              <a href={mapLink} target="_blank" rel="noreferrer" className="-my-2.5 py-2.5 font-medium underline-offset-4 hover:underline">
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
      <div className="mx-auto w-full max-w-[1800px] px-3 pt-[96px] sm:px-5 lg:px-8 lg:pt-28">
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
