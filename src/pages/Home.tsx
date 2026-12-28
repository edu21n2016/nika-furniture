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
import { ShopMap } from '../components/ShopMap'
import { CardSkeletons, ErrorState } from '../components/States'
import { WoodFrame } from '../components/wood/WoodFrame'
import { WoodSign } from '../components/wood/WoodSign'
import { getHeroSlides, getProducts, getRooms } from '../data/api'
import type { Product, Room } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useChatAside } from '../hooks/useChatAside'
import { useOpenNow } from '../hooks/useOpenNow'
import { usePageMeta } from '../hooks/usePageMeta'
import { useSite } from '../hooks/useSite'
import { mapLink } from '../lib/contact'
import { HOME_ROOMS, homePieces } from '../lib/homePlaces'
import { useReveal } from '../hooks/useReveal'
import { useLanguage } from '../i18n'

/** The first rooms on one television, always the same number. The others are in the Showroom. */
function Rooms({ rooms, products }: { rooms: Room[]; products: Product[] }) {
  const { t } = useLanguage()
  if (!rooms.length) return null
  return (
    <section className="section overflow-x-clip">
      <div className="container-site">
        <div className="mx-auto mb-8 max-w-3xl text-center lg:mb-10">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{t.home.roomsTitle}</h2>
          <p className="lead mx-auto mt-4 max-w-2xl">{t.showroom.lead}</p>
        </div>
        <RoomTv rooms={rooms.slice(0, HOME_ROOMS)} products={products} />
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

/**
 * The main piece under a picture lamp in the middle, with up to four at both sides. When the shop
 * allows more places (HOME_PLACES), the rest stand in a row below, never one alone. Any number from 1 to 9 fills the section.
 */
function Featured({ products, rooms }: { products: Product[]; rooms: Room[] }) {
  const { t, pick } = useLanguage()
  const ref = useReveal<HTMLDivElement>()
  const [lead, ...rest] = homePieces(products)
  if (!lead) return null
  const sideCount = rest.length <= 4 ? rest.length : rest.length === 5 ? 2 : 4
  const side = rest.slice(0, sideCount)
  const below = rest.slice(sideCount)
  // On phones and tablets the others stand two by two; an odd last one takes the full line.
  const lastAlone = (index: number) => rest.length % 2 === 1 && index === rest.length - 1
  const roomOf = (product: Product) => rooms.find((room) => room.slug === product.room)
  return (
    <section className="section on-mist lamp-wall">
      <div className="container-site">
        <div className="mx-auto mb-14 max-w-3xl text-center lg:mb-20">
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{t.home.signatureTitle}</h2>
          <p className="lead mt-4">{t.home.signatureLead}</p>
        </div>
        <div ref={ref} className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-[1fr_1.4fr_1fr] lg:grid-rows-[repeat(2,minmax(22rem,auto))] lg:gap-x-8">
          <Link to={`/showroom/${lead.slug}`} className={`group relative col-span-2 flex flex-col lg:row-span-2 lg:row-start-1 ${LEAD_PLACES[side.length] ?? 'lg:col-span-1 lg:col-start-2'}`}>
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
          {side.map((product, index) => (
            <div key={product.slug} className={`${SIDE_PLACES[side.length][index]} ${lastAlone(index) ? 'max-lg:col-span-2' : ''}`}>
              <ProductCard product={product} room={roomOf(product)} fill shape={lastAlone(index) ? 'aspect-[4/3]' : undefined} sizes="(min-width: 1024px) 30vw, 50vw" />
            </div>
          ))}
          {below.length > 0 && (
            <div className="contents lg:col-span-3 lg:row-start-3 lg:mt-4 lg:flex lg:gap-8">
              {below.map((product, index) => (
                <div key={product.slug} className={`min-w-0 lg:flex-1 ${lastAlone(sideCount + index) ? 'max-lg:col-span-2' : ''}`}>
                  <ProductCard product={product} room={roomOf(product)} shape={`${lastAlone(sideCount + index) ? 'aspect-[4/3]' : 'aspect-[4/5]'} lg:aspect-auto lg:h-[22rem]`} sizes="(min-width: 1024px) 33vw, 50vw" />
                </div>
              ))}
            </div>
          )}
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
    <section className="container-site pb-2 pt-14 sm:pt-16 lg:pt-20">
      <WoodSign>
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="h-display carved text-3xl sm:text-4xl lg:text-6xl">{t.home.customTitle}</h2>
            <p className="lead mt-4 max-w-xl text-white/90">{t.home.customLead}</p>
          </div>
          <Link to="/contact?room=custom#order" className="btn btn-primary shrink-0 self-start lg:self-auto">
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

/** Address, hours (and if the shop is open now), contact buttons, and the map in a thin wooden frame. */
function VisitSection({ title, lead }: { title: string; lead: string }) {
  const { t, pick } = useLanguage()
  const site = useSite()
  const { open } = useOpenNow()
  const partRef = useChatAside<HTMLElement>()
  return (
    <section ref={partRef} className="section">
      <div className="container-site grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2 className="h-display wood-text text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
          <p className="lead mt-4 max-w-xl">{lead}</p>
          {/* Address and hours on one wooden board, like the sign at the shop door. */}
          <ul className="door-sign mt-8 max-w-xl divide-y divide-white/15 px-5 text-white sm:px-6">
            <li className="flex items-center gap-4 py-4">
              <span className="brass-plate !h-11 !w-11">
                <MapPin size={20} />
              </span>
              <a href={mapLink(site)} target="_blank" rel="noreferrer" className="py-2.5 font-bold leading-snug underline-offset-4 sm:text-lg hover:underline">
                {pick(site.address)}
              </a>
            </li>
            <li className="flex items-center gap-4 py-4">
              <span className="brass-plate !h-11 !w-11">
                <Clock size={20} />
              </span>
              <div>
                <p className="font-bold leading-snug [text-wrap:balance] sm:text-lg">{pick(site.hours)}</p>
                <p className="mt-1 flex items-center gap-2 text-[15px] text-white/90">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${open ? 'bg-[#7ddc8e]' : 'bg-[#ef8a80]'}`} />
                  {open ? t.contactPage.openNow : t.contactPage.closedNow}
                </p>
              </div>
            </li>
          </ul>
          <div className="mt-8">
            <ContactActions channels={['call', 'telegram', 'whatsapp']} />
          </div>
        </div>
        <WoodFrame className="[--arch:var(--arch-sm)]">
          <ShopMap className="h-80 lg:h-[440px]" />
        </WoodFrame>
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
        {/* The films need no data, so Home still opens well when the slides cannot be loaded. */}
        {hero.data || hero.error ? <HeroSlider photos={hero.data ?? []} /> : <div className="arch h-[calc(100svh-118px)] max-h-[654px] min-h-[554px] bg-mist-deep lg:aspect-video lg:h-auto lg:max-h-[calc(100svh-142px)]" />}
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
