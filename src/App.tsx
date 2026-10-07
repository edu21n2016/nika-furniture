import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, AtSign, Bookmark, CheckCircle2, ChevronDown, Clock3, ExternalLink, Heart, Mail, MapPin, Menu, MessageCircle, Phone, Play, Send, Share2, X } from 'lucide-react'
import { ParticleHeadline } from './ParticleHeadline'
import { PARTICLE_INTRO_COMPLETE } from './ParticleScene'
import {
  achievements,
  contact,
  furniture,
  heroSlides,
  Item,
  navItems,
  newArrivals,
  signaturePieces,
  workshopCaptions,
} from './content'

type Page = 'home' | 'about' | 'furniture' | 'contact'

const pageFromPath = (): Page => {
  const path = window.location.pathname.replace(/\/$/, '')
  if (path === '/about') return 'about'
  if (path === '/furniture') return 'furniture'
  if (path === '/contact') return 'contact'
  return 'home'
}

const pagePath = (label: string) => {
  const value = label.toLowerCase()
  return value === 'home' ? '/' : `/${value}`
}

const pageFromPathLabel = (label: string): Page => {
  const value = pagePath(label).slice(1)
  return (value === 'shop' ? 'furniture' : value || 'home') as Page
}

const shopCategories = [
  { label: 'FURNITURE', category: 'All', heroTitle: 'SIGNATURE PIECES.', image: furniture[4].image, items: ['Signature pieces', 'New arrivals'] },
  { label: 'LIVING ROOM', category: 'Living', heroTitle: 'LIVING ROOM.', image: furniture[0].image, items: ['Sofas', 'Lounge pieces'] },
  { label: 'BEDROOM', category: 'Bedroom', heroTitle: 'BEDS & NIGHT STANDS.', image: furniture[1].image, items: ['Beds', 'Quiet frames'] },
  { label: 'DINING & KITCHEN', category: 'Dining', heroTitle: 'DINING, MADE WELL.', image: furniture[2].image, items: ['Dining tables', 'Consoles'] },
  { label: 'TABLES', category: 'Tables', heroTitle: 'TABLES WITH PURPOSE.', image: furniture[4].image, items: ['Center tables', 'Coffee tables'] },
  { label: 'WORKSHOP', category: 'Workshop', heroTitle: 'MADE BY HAND.', image: furniture[3].image, items: ['Custom woodwork', 'Carved details'] },
]

function Heading({
  label,
  title,
  dark = false,
  size = 'md',
}: {
  label: string
  title: string
  dark?: boolean
  size?: 'md' | 'lg'
}) {
  return (
    <div className="mb-10 animate-[reveal_.6s_ease-out_both] md:mb-14">
      <p className={`mb-3 text-[10px] font-semibold tracking-[.3em] uppercase ${dark ? 'text-stone-400' : 'text-stone-500'}`}>
        {label}
      </p>
      <h2 className={`font-serif font-light tracking-tight ${size === 'lg' ? 'text-4xl md:text-6xl' : 'text-4xl md:text-5xl'} ${dark ? 'text-stone-100' : 'text-stone-900'}`}>
        {title}
      </h2>
    </div>
  )
}
// Lighter figure reused by the project, craftsmanship and showroom blocks —
// intentionally borderless, unlike the denser signature tiles.
function EditorialFigure({ item, className = '', ratio = 'aspect-[4/5]' }: { item: Item; className?: string; ratio?: string }) {
  return (
    <figure className={`group ${className}`}>
      <div className={`overflow-hidden rounded-sm bg-stone-200 ${ratio}`}>
        <img src={item.image} alt={item.title} className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" />
      </div>
      <figcaption className="mt-5">
        <h3 className="font-serif text-xl text-stone-900">{item.title}</h3>
        <p className="mt-1 text-[10px] tracking-widest text-stone-500 uppercase">{item.text}</p>
      </figcaption>
    </figure>
  )
}
function SignatureTile({
  item,
  className = '',
  ratio = 'aspect-[4/5]',
  onOpen,
}: {
  item: Item
  className?: string
  ratio?: string
  onOpen: () => void
}) {
  const [light, setLight] = useState({ x: 50, y: 50 })

  const track = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setLight({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    })
  }

  return (
    <article className={`signature-tile group relative ${className}`} onMouseMove={track}>
      <button type="button" onClick={onOpen} aria-label={`View ${item.title}`} className={`tile-frame block ${ratio}`}>
        <img src={item.image} alt={item.title} />
        <span className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/10 to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100" />
        <span className="absolute bottom-5 left-5 translate-y-3 text-left opacity-0 transition-all duration-700 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <span className="block font-serif text-xl text-white">{item.title}</span>
          <span className="mt-1 block text-[10px] tracking-widest text-stone-300 uppercase">{item.text}</span>
          <span className="mt-2 inline-flex items-center gap-2 text-[10px] tracking-widest text-white uppercase">
            View Piece <ArrowRight size={13} />
          </span>
        </span>
      </button>
      {/* Soft light that follows the cursor over the tile. */}
      <span aria-hidden="true" className="cursor-light" style={{ left: `${light.x}%`, top: `${light.y}%` }} />
    </article>
  )
}
function PieceLightbox({ item, onClose }: { item: Item | null; onClose: () => void }) {
  useEffect(() => {
    if (!item) return undefined
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  if (!item) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={item.title} className="fixed inset-0 z-[60] grid place-items-center bg-stone-950/90 p-5 backdrop-blur-sm" onClick={onClose}>
      <div className="grid w-full max-w-4xl overflow-hidden bg-[#fdfcf9] md:grid-cols-2" onClick={(event) => event.stopPropagation()}>
        <img src={item.image} alt={item.title} className="h-64 w-full object-cover md:h-full" />
        <div className="relative p-8 md:p-10">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute top-5 right-5 text-stone-500 transition hover:text-stone-900">
            <X size={20} />
          </button>
          <p className="text-[10px] tracking-[.3em] text-stone-500 uppercase">Signature Piece</p>
          <h3 className="mt-4 font-serif text-3xl font-light text-stone-900">{item.title}</h3>
          <p className="mt-4 text-[10px] tracking-widest text-stone-500 uppercase">{item.text}</p>
          <p className="mt-6 text-sm leading-7 text-stone-600">
            Made in our Addis Ababa workshop from carefully selected solid wood. Visit the showroom to experience the materials, finishes and craftsmanship in person.
          </p>
        </div>
      </div>
    </div>
  )
}
function BrandCursor() {
  const cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined
    const follow = (event: PointerEvent) => {
      cursor.current?.style.setProperty('--cursor-x', `${event.clientX}px`)
      cursor.current?.style.setProperty('--cursor-y', `${event.clientY}px`)
      cursor.current?.classList.toggle('is-active', Boolean((event.target as HTMLElement).closest('a,button')))
    }
    window.addEventListener('pointermove', follow)
    return () => window.removeEventListener('pointermove', follow)
  }, [])
  return <div ref={cursor} className="brand-cursor" aria-hidden="true" />
}
function Header({ page }: { page: Page }) {
  const [open, setOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // The three header items (logo, links, CTA) have different natural heights, so
  // `items-center` alone leaves them looking misaligned. Each is boxed to the same
  // 56px line, so all three share one centre line down the 96px bar. The links sit
  // in their own absolutely-centred group so the set is centred on the page, not
  // merely balanced between the logo and the CTA.
  return (
    <header className={`site-header fixed inset-x-0 top-0 z-50${scrolled ? ' is-scrolled' : ''}`}>
      <nav className="nav-bar relative mx-auto flex h-20 max-w-[1500px] items-center justify-between gap-6 px-5 md:h-24 md:px-8">
        <a href="/" aria-label="ANIKA home" className="brand-mark flex h-[64px] shrink-0 items-center overflow-visible md:h-[76px]"><img src="/images/logow-removebg-preview.png" alt="ANIKA" className="brand-mark__img h-[64px] w-auto max-w-none object-contain object-left md:h-[76px]" /></a>
        <div className="nav-links relative hidden h-12 items-center justify-center gap-1 md:absolute md:left-1/2 md:-translate-x-1/2 md:flex">
          {navItems.map((item) => item === 'Shop' ? <div key={item} className="nav-shop" onMouseEnter={() => setShopOpen(true)} onMouseLeave={() => setShopOpen(false)}><a href="/furniture" onFocus={() => setShopOpen(true)} className={`nav-link rounded-full px-3 text-[11px] font-semibold tracking-[.16em] uppercase ${page === 'furniture' ? 'is-current' : ''}`}>{item}<ChevronDown size={14} /></a>{shopOpen && <ShopMegaMenu />}</div> : <a key={item} href={pagePath(item)} className={`nav-link rounded-full px-3 text-[11px] font-semibold tracking-[.16em] uppercase ${page === pageFromPathLabel(item) ? 'is-current' : ''}`}>{item}</a>)}
        </div>
        <a href="/contact" className="nav-cta hidden shrink-0 items-center gap-2 rounded-full border px-5 py-3 text-[10px] leading-none tracking-[.16em] uppercase md:inline-flex">Start a project <ArrowUpRight size={14} /></a>
        <button className="nav-menu md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}><Menu size={22} /></button>
      </nav>
      {open && <div className="mobile-panel border-t border-white/10 bg-stone-950/95 px-6 pb-5 pt-2 backdrop-blur-md md:hidden">{navItems.map((item) => item === 'Shop' ? <div key={item} className="mobile-shop"><a href="/furniture" onClick={() => setOpen(false)} className="nav-link block px-2 py-3 text-sm tracking-[.16em] uppercase">Shop <ChevronDown size={15} /></a><div className="mobile-shop__links">{shopCategories.map((category) => <a key={category.category} href={`/furniture?category=${category.category}`} onClick={() => setOpen(false)}>{category.label}</a>)}</div></div> : <a key={item} href={pagePath(item)} onClick={() => setOpen(false)} className="nav-link block px-2 py-3 text-sm tracking-[.16em] uppercase">{item}</a>)}</div>}
    </header>
  )
}

function ShopMegaMenu() {
  const [active, setActive] = useState(shopCategories[0])
  return (
    <div className="shop-mega" onClick={(event) => event.stopPropagation()}>
      <div className="shop-mega__visual"><img src={active.image} alt={active.label} /><div><small>ANIKA / SHOP</small><strong>{active.label}</strong><a href={`/furniture?category=${active.category}`}>Explore selection <ArrowUpRight size={14} /></a></div></div>
      <div className="shop-mega__columns">{shopCategories.map((category) => <div key={category.category} onMouseEnter={() => setActive(category)}><a href={`/furniture?category=${category.category}`} className={active.category === category.category ? 'is-active' : ''}>{category.label}</a>{category.items.map((item) => <span key={item}>{item}</span>)}</div>)}</div>
    </div>
  )
}
function Hero() {
  const [slide, setSlide] = useState(0)
  const [failedVideoSlide, setFailedVideoSlide] = useState<number | null>(null)
  const current = heroSlides[slide]
  const advance = () => setSlide((value) => (value + 1) % heroSlides.length)
  useEffect(() => {
    if (current.video && failedVideoSlide !== slide) return undefined
    const timer = window.setTimeout(advance, 6500)
    return () => window.clearTimeout(timer)
  }, [slide, current.video, failedVideoSlide])
  // No bottom padding: the hero runs straight into the signature section so no
  // empty strip of page background shows underneath it.
  return <section id="home" className="relative flex min-h-svh flex-col justify-center px-2 pt-20 text-white md:px-4 md:pt-28">
    {/* Near-full-width image panel: the frame runs close to the viewport edges so
        only a slim band of dust shows, rather than a wide empty margin each side. */}
    <div className="hero-glass mx-auto flex min-h-[88svh] w-full max-w-[1900px] flex-col justify-center px-5 py-12 md:px-16 md:py-14">
      {heroSlides.map((item, index) => <div key={item.image} className={`hero-media absolute inset-0 ${index === slide ? 'is-active' : ''}`}><div className="hero-media__grain" />{index === slide && item.video && failedVideoSlide !== slide ? <video key={item.video} autoPlay muted playsInline poster={item.image} onEnded={advance} onError={() => setFailedVideoSlide(slide)}><source src={item.video} type="video/mp4" /></video> : <img src={item.image} alt="ANIKA furniture interior" />}</div>)}
      {/* Readability wash only — concentrated on the left, where the headline and
          copy sit, and almost absent on the right so the photograph reads crisp. */}
      <div className="absolute inset-0 bg-gradient-to-r from-stone-950/55 via-transparent to-transparent" />
      {/* Narrow band at the very top: gives the header something to sit on where
          the photo runs bright. Fades out well above the headline. */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-stone-950/60 to-transparent" />
      <div className="hero-controls absolute right-5 bottom-6 z-10 md:right-12 md:bottom-10"><div className="hero-controls__buttons"><button onClick={() => setSlide((slide + heroSlides.length - 1) % heroSlides.length)} aria-label="Previous feature" className="hero-ghost grid h-10 w-10 place-items-center rounded-full border-white/40"><ArrowLeft size={17}/></button><span className="w-12 text-center text-[10px] tracking-[.18em] text-white">0{slide + 1} / 0{heroSlides.length}</span><button onClick={advance} aria-label="Next feature" className="hero-ghost grid h-10 w-10 place-items-center rounded-full border-white/40"><ArrowRight size={17}/></button></div><div className="hero-progress"><span key={slide} /></div></div>
      <motion.div key={current.title[0]} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="relative w-full"><p className="mb-5 text-[10px] tracking-[.25em] text-stone-300 uppercase">{current.eyebrow}</p><h1 className="font-serif text-6xl leading-[.9] font-light tracking-tighter md:text-8xl"><span className="hero-word">{current.title[0]}</span><br /><em className="hero-word hero-word--accent">{current.title[1]}</em></h1><p className="mt-7 max-w-md text-sm leading-7 text-stone-200">{current.copy}</p><div className="mt-9 flex flex-wrap gap-4"><a href="/furniture" className="hero-cta border-white/60 bg-white/10 px-6 py-3 text-xs tracking-widest uppercase">Explore Our Work</a><a href="/about" className="hero-ghost border-white/35 px-6 py-3 text-xs tracking-widest uppercase">Discover ANIKA</a></div></motion.div>
    </div>
  </section>
}
function Signature({ preview = false }: { preview?: boolean }) {
  const [active, setActive] = useState<Item | null>(null)
  const open = (item: Item) => {
    if (preview) window.location.href = `/furniture?product=${encodeURIComponent(item.title)}`
    else setActive(item)
  }
  return (
    <section id="furniture" className="relative scroll-mt-24 px-6 pb-6 pt-12 md:px-8 md:pb-8 md:pt-14">
      {/* Wider than the text column on purpose, so the gallery reads as the hero of
          this section. md:px-8 gutter plus max-w-[1560px] leaves a slim but clearly
          intentional margin at a 1440px viewport — enough to read as designed
          breathing space, without the wide band of empty background the narrower
          container used to leave on each side. */}
      <div className="mx-auto max-w-[1560px]">
        {/* Full-width headline that assembles itself from wood chips flying in from
            all four edges — and replays every time the section scrolls into view. */}
        {/* Height scales with the viewport so the auto-fitted letters are never
            clipped top or bottom, and the text sits inside a centered column. The box
            is symmetric about the page centre, and the particle mask centres its own
            text within it, so the word stays optically centred at every width. */}
        <ParticleHeadline text="SIGNATURE PIECES" mode="assemble" weight={300} className="mx-auto h-[64px] w-full max-w-[880px] md:h-[112px]" />
        {/* Description: a step up from the muted body copy elsewhere — medium weight
            and a slightly larger size so it reads as an intentional lead-in to the
            gallery rather than a caption. Still the same stone tone, so it stays in
            the existing palette. */}
        <p className="mx-auto mt-6 mb-11 max-w-2xl text-center text-base leading-8 font-medium text-stone-700 md:mt-7 md:mb-12 md:text-lg">
          Discover a selection of Anika&rsquo;s finest furniture, thoughtfully designed to bring
          warmth, comfort, and character to every space.
        </p>
        {/* Five-piece gallery in two columns. Each column is a two-part stack:

            left  — a wide tile above the tall feature
            right — three wide tiles
            Every tile in a column shares that column's width, so both outer
            edges run perfectly straight even though the tiles differ in height. */}
        <div className="signature-gallery mx-auto grid max-w-[1280px] gap-4 md:grid-cols-2 md:gap-5">
          {/* Left column: wide tile on top, tall feature below. */}
          <div className="grid gap-4 md:gap-5">
            <SignatureTile item={signaturePieces[4]} onOpen={() => open(signaturePieces[4])} ratio="aspect-[16/10]" />
            <SignatureTile item={signaturePieces[0]} onOpen={() => open(signaturePieces[0])} ratio="aspect-[4/5]" />
          </div>
          {/* Right column: three wide tiles. */}
          <div className="grid gap-4 md:gap-5">
            <SignatureTile item={signaturePieces[3]} onOpen={() => open(signaturePieces[3])} ratio="aspect-[16/10]" />
            <SignatureTile item={signaturePieces[2]} onOpen={() => open(signaturePieces[2])} ratio="aspect-[16/10]" />
            <SignatureTile item={signaturePieces[1]} onOpen={() => open(signaturePieces[1])} ratio="aspect-[16/10]" />
          </div>
        </div>
        {/* Centred showroom CTA under the whole gallery. Sized and weighted like a
            navigation control rather than a shopping button: it lifts slightly on
            hover, the fill wipes to burgundy, and the arrow shifts with it. */}
        <div className="mt-10 flex justify-center md:mt-12">
          <a
            href="/furniture"
            className="view-all-btn inline-flex items-center gap-3 border border-stone-900/25 bg-transparent px-9 py-4 text-[10px] tracking-[.25em] text-stone-900 uppercase"
          >
            View All Products
            <ArrowRight size={14} className="view-all-btn__arrow" />
          </a>
        </div>
      </div>
      <PieceLightbox item={active} onClose={() => setActive(null)} />
    </section>
  )
}

type CatalogProduct = Item & { category: string; material: string; dimensions: string; gallery: string[] }

const catalogProducts: CatalogProduct[] = [
  { ...signaturePieces[0], category: 'Living', material: 'Upholstery / Solid wood', dimensions: '240 × 92 × 82 cm', gallery: [signaturePieces[0].image, furniture[4].image, furniture[3].image] },
  { ...signaturePieces[1], category: 'Bedroom', material: 'Walnut / Hand finished', dimensions: '210 × 220 × 105 cm', gallery: [signaturePieces[1].image, furniture[3].image, furniture[4].image] },
  { ...signaturePieces[2], category: 'Dining', material: 'Solid wood / Made to order', dimensions: '220 × 100 × 76 cm', gallery: [signaturePieces[2].image, furniture[4].image, furniture[0].image] },
  { ...signaturePieces[3], category: 'Workshop', material: 'Carved detail / Natural oil', dimensions: 'Custom commission', gallery: [signaturePieces[3].image, furniture[2].image, furniture[1].image] },
  { ...signaturePieces[4], category: 'Tables', material: 'Oak / Oil finish', dimensions: '180 × 74 × 42 cm', gallery: [signaturePieces[4].image, furniture[2].image, furniture[3].image] },
]

function ProductDetail({ product, onClose }: { product: CatalogProduct; onClose: () => void }) {
  const [image, setImage] = useState(product.gallery[0])
  return (
    <div className="product-detail-backdrop" role="dialog" aria-modal="true" aria-label={product.title} onClick={onClose}>
      <div className="product-detail" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="product-detail__close" onClick={onClose} aria-label="Close product details"><X size={20} /></button>
        <div className="product-detail__gallery"><img src={image} alt={product.title} /><div>{product.gallery.map((galleryImage, index) => <button key={galleryImage} type="button" className={image === galleryImage ? 'is-active' : ''} onClick={() => setImage(galleryImage)}><img src={galleryImage} alt={`${product.title} view ${index + 1}`} /></button>)}</div></div>
        <div className="product-detail__copy"><p className="section-kicker">{product.category} / ANIKA collection</p><h2>{product.title}</h2><p className="product-detail__meta">{product.material}</p><p className="product-detail__description">A considered piece shaped around proportion, comfort and the character of solid wood. Talk to the studio about finishes, sizing and a version made for your room.</p><dl><div><dt>Dimensions</dt><dd>{product.dimensions}</dd></div><div><dt>Made in</dt><dd>Addis Ababa workshop</dd></div></dl><a href="/contact" className="product-detail__cta">Ask about this piece <ArrowUpRight size={15} /></a></div>
      </div>
    </div>
  )
}

function FurnitureCatalog() {
  const initialProduct = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('product') : null
  const requestedCategory = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('category') : null
  const category = ['All', 'Living', 'Bedroom', 'Dining', 'Tables', 'Workshop'].includes(requestedCategory ?? '') ? requestedCategory as string : 'All'
  const [selected, setSelected] = useState<CatalogProduct | null>(() => catalogProducts.find((product) => product.title === initialProduct) ?? null)
  const visible = category === 'All' ? catalogProducts : catalogProducts.filter((product) => product.category === category)
  return (
    <section className="catalog-section px-6 pb-16 md:px-8 md:pb-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="catalog-heading"><div><p className="section-kicker">ANIKA / {category === 'All' ? 'SIGNATURE COLLECTION' : category.toUpperCase()}</p><h2>{category === 'All' ? 'Find the piece that changes the room.' : `Made for ${category.toLowerCase()}.`}</h2></div><a href="/furniture" className="catalog-heading__link">Change selection <ArrowUpRight size={15} /></a></div>
        <div className="catalog-grid">{visible.map((product, index) => <button type="button" key={product.title} className={`catalog-card catalog-card--${index % 4}`} onClick={() => setSelected(product)}><span className="catalog-card__image"><img src={product.image} alt={product.title} /></span><span className="catalog-card__info"><span><strong>{product.title}</strong><small>{product.material}</small></span><ArrowUpRight size={17} /></span></button>)}</div>
      </div>
      {selected && <ProductDetail product={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}

function FurnitureLanding() {
  const requestedCategory = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('category') : null
  const selected = shopCategories.find((item) => item.category === requestedCategory) ?? shopCategories[0]
  return (
    <section className="furniture-landing px-6 pb-12 pt-28 md:px-8 md:pb-18 md:pt-40">
      <div className="mx-auto grid max-w-[1280px] items-end gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <div><p className="section-kicker">ANIKA / SHOP / {selected.label}</p><h1 className="arrivals-title furniture-landing__title text-left">{selected.heroTitle.split(' ').map((word, index) => <span key={`${word}-${index}`}>{word}{index < selected.heroTitle.split(' ').length - 1 ? ' ' : ''}{index === 1 && <br />}</span>)}</h1><p className="furniture-landing__copy">Choose a room, find a form, and make it yours. Every piece is designed with a clear purpose and finished by hand in Addis Ababa.</p></div>
        <div className="furniture-landing__image"><img src={selected.image} alt={`${selected.label.toLowerCase()} collection`} /><span>{selected.category === 'All' ? '01 / 05' : selected.label}</span></div>
      </div>
    </section>
  )
}
// New Arrivals — the rail drifts right-to-left on its own, forever. The card list is
// rendered twice inside a track that translates -50%, so the second copy is always
// sliding in behind the first and the loop never shows a seam. The animation is
// paused while the pointer is over the rail, which is what makes manual control
// possible: a wheel or horizontal trackpad gesture over the rail advances it himself.
// Reduced-motion users get a static row they can scroll normally.
function NewArrivals() {
  const railRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<CatalogProduct | null>(null)

  // A hand-driven NUDGE on top of the CSS loop.
  //
  // The track is animated by CSS, so its transform is not a value React owns. Rather
  // than fight the animation by writing to the same transform, the manual offset is
  // kept in a CSS custom property and composed in: the track's transform is
  // `translateX(calc(var(--marquee-shift) - 50%))`, and this effect only ever adds to
  // `--marquee-shift`. That way a wheel spin and the idle drift add up instead of
  // overwriting each other. The shift is wrapped to one group width so it cannot grow
  // without bound, and the duplicated card list is what makes the wrap invisible.
  useEffect(() => {
    const rail = railRef.current
    const track = trackRef.current
    if (!rail || !track) return undefined

    // One half of the track — the width of a single copy of the ten cards, including
    // the trailing gap, which is exactly how far the animation travels.
    const groupWidth = () => track.scrollWidth / 2 || 1

    let shift = 0
    // Wheel deltas arrive in bursts; accumulating them into one pending value and
    // flushing once per frame keeps the movement smooth instead of steppy.
    let pending = 0
    let frame = 0

    const flush = () => {
      frame = 0
      if (!pending) return
      shift += pending
      pending = 0
      const width = groupWidth()
      // Wrap into (-width, 0] so the value stays in the range the animation expects.
      shift = -(((-shift % width) + width) % width)
      track.style.setProperty('--marquee-shift', `${shift}px`)
    }

    // PAGE FIRST. A vertical wheel belongs to the page.
    //
    // The rail used to swallow every wheel event, so arriving at New Arrivals from
    // above and scrolling down simply advanced the cards and the page never moved —
    // the visitor got stuck in the section. Now the rail only takes a gesture it can
    // actually act on:
    //
    //   • a genuine horizontal gesture (trackpad swipe, shift+wheel) drives the cards
    //   • a vertical wheel only drives them while there is nothing left to reveal
    //     below, so the page scrolls down first and the rail takes over at the end
    //
    // Either way the cards stay steerable — that behaviour is kept — but scrolling the
    // page always wins the race.
    const atPageBottom = () =>
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3

    const onWheel = (event: WheelEvent) => {
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY)
      if (!horizontal) {
        // Vertical, over the rail: the customer asked for the page to keep moving when
        // arriving here from above. Once the page has nowhere further to go the rail
        // takes the vertical wheel again, so the cards never become unreachable.
        if (!atPageBottom()) return
      }
      const delta = horizontal ? event.deltaX : event.deltaY
      if (!delta) return
      // Only the gesture the rail is actually consuming is prevented, so a vertical
      // wheel over the rail scrolls the page as normal.
      event.preventDefault()
      pending += delta
      if (!frame) frame = window.requestAnimationFrame(flush)
    }

    rail.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      rail.removeEventListener('wheel', onWheel)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section className="relative px-6 pb-12 pt-6 md:px-8 md:pb-16 md:pt-8">
      {/* Solid type, not particles, and NOT moving: the title is static text in the
          same woody tone the particle headlines average out to, so the three section
          titles read as one family — but only the image rail below it travels. */}
      <div className="mx-auto max-w-[1560px]">
        <h2 className="arrivals-title">NEW ARRIVALS</h2>
        {/* The supporting line sits directly on the page background — no panel — now
            that nothing is moving underneath it. */}
        <p className="mx-auto mt-6 mb-11 max-w-xl text-center text-sm leading-7 text-stone-700 md:mt-8 md:mb-12">
          The latest pieces to leave our workshop — a slow drift through the full rail.
        </p>
      </div>

      {/* The rail runs edge to edge: the section's own padding is cancelled with
          negative margins so the cards pass across the full width of the page. The
          list is printed twice; the duplicate is hidden from assistive tech, since it
          is the same ten pieces and only exists to close the loop. */}
      <div id="arrivals-rail" ref={railRef} className="arrivals-rail -mx-6 md:-mx-8">
        <div className="arrivals-rail__track" ref={trackRef}>
          {[0, 1].map((pass) => (
            <div className="arrivals-rail__group" key={pass} aria-hidden={pass === 1}>
              {newArrivals.map((item, index) => (
                <article key={`${pass}-${item.title}-${index}`} className="arrival-card" role={pass === 0 ? 'button' : undefined} tabIndex={pass === 0 ? 0 : -1} onClick={pass === 0 ? () => setSelected({ ...item, category: 'New arrival', material: item.text, dimensions: 'Made to order', gallery: [item.image] }) : undefined} onKeyDown={pass === 0 ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelected({ ...item, category: 'New arrival', material: item.text, dimensions: 'Made to order', gallery: [item.image] }) } } : undefined}>
                  <div className="arrival-card__frame">
                    <img src={item.image} alt={pass === 0 ? item.title : ''} />
                    {item.tag && <span className="discount-badge">{item.tag}</span>}
                  </div>
                  <div className="mt-5">
                    <h3 className="font-serif text-xl font-light text-stone-900">{item.title}</h3>
                    <p className="mt-2 text-[10px] tracking-widest text-stone-500 uppercase">{item.text}</p>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
      {selected && <ProductDetail product={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}

// Wood Work / "Who We Are". The workshop photograph on the left, flush against a
// white copy card on its right that matches the photograph's exact size, with a
// floating stat card sitting on the image's far-left edge. The card sits on white so
// every word is legible against the dust.
function Craftsmanship() {
  const promises = [
    { title: 'Trusted Furniture Store', text: 'Handcrafted with attention to material and detail.' },
    { title: 'Bespoke Customization', text: 'Tailored to fit your architectural space.' },
    { title: 'Safe Delivery & Setup', text: 'Direct white-glove installation from our workshop.' },
  ]
  // One proof figure: the years of experience. The client count was dropped at the
  // client's request, so the card carries a single number and reads as a statement
  // rather than a list.
  const stats = [{ value: '10+', label: 'Years of Experience' }]
  return (
    // Only a small inset above: the rail already closes with its own bottom padding,
    // so a large value here stacks a dead white band between the two sections.
    <section id="about" className="about-section relative px-6 pb-16 pt-10 md:px-8 md:pb-24 md:pt-14">
      <div className="about-section__bar mx-auto mb-8 flex max-w-[1500px] items-center justify-between"><span>ANIKA / ABOUT</span><span>ADDIS ABABA — EST. 2014</span></div>
      {/* Two columns pressed together: the photograph on the left and the white copy
          card on the right, with no gap at all between them. The columns are equal
          width now (`1fr 1fr`), so the white panel is as large as the image rather
          than a narrower strip beside it. The split only happens at lg; below that
          the image stacks above the card and the pair still reads as one block. */}
      <div className="mx-auto grid max-w-[1500px] items-stretch lg:grid-cols-2">
        {/* The photograph plus its floating proof card, on the left. It stretches to
            the card's height so the two remain flush however the copy wraps. */}
        <div className="relative lg:order-1">
          <img
            src={furniture[3].image}
            alt="Hands at work in the ANIKA workshop"
            className="h-[440px] w-full rounded-sm object-cover md:h-[680px] lg:h-full lg:rounded-bl-none lg:rounded-r-none"
          />
          {/* The proof card hangs off the image's bottom-left corner: most of it sits
              clear of the photograph, on the page background, with only its top-right
              corner overlapping the image — so the figure reads as a label pinned to
              the last edge rather than a card resting inside the photo. It only works
              from lg up, where the section has room; below that it returns to a plain
              card inside the image (see .who-badge in the stylesheet). */}
          <div className="who-badge">
            {stats.map((stat) => (
              <div key={stat.label} className="who-badge__stat">
                <span className="who-badge__value">{stat.value}</span>
                <p className="who-badge__label">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* The entire copy column is one solid white card — heading, sentence and the
            three promises — so nothing here has to compete with the dust field. It
            butts directly against the photograph: square on the left, rounded on the
            right, so the two columns read as a single attached panel. */}
        <div className="who-card lg:order-2">
          {/* Same particle engine as SIGNATURE PIECES: the chips fly in from all four
              edges and assemble the words every time the block scrolls into view. It
              is larger here than the old text version — the chip mass is what gives it
              equal weight to the other two section titles. */}
          <h2 className="arrivals-title about-title mb-4 text-left md:mb-5">WHO WE ARE</h2>
          <h2 className="who-title">Let us turn your home into a sanctuary.</h2>
          {/* One added sentence of breathing room: the copy column now carries the
              same weight as the photograph beside it instead of ending abruptly
              above the three promises. */}
          <p className="who-lead">
            Every piece begins in our Addis Ababa workshop, where seasoned solid wood is
            shaped, joined and finished by hand — measured to your space and built to be
            lived with for decades, not seasons.
          </p>
          <ul className="mt-10 space-y-7">
            {promises.map((promise) => (
              <li key={promise.title} className="flex gap-4">
                {/* Gold tick mark, drawn inline so it stays crisp at any size. */}
                <span aria-hidden="true" className="who-tick">
                  <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 8.5l3.5 3.5 7-8" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-stone-900">{promise.title}</p>
                  <p className="mt-1 text-sm leading-7 text-stone-600">{promise.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function AboutValues() {
  const values = [
    ['01', 'Our mission', 'To make furniture with warmth, clarity and lasting usefulness — pieces that make a house feel like home.'],
    ['02', 'Our vision', 'To grow an Addis Ababa design studio known for thoughtful proportions, honest materials and careful making.'],
    ['03', 'Our people', 'Designers, makers and finishers working closely together from the first sketch to the final delivery.'],
  ]
  return (
    <section className="about-values px-6 pb-20 pt-4 md:px-8 md:pb-28 md:pt-8">
      <div className="mx-auto max-w-[1500px]"><div className="about-values__head"><div><p className="section-kicker">What guides us</p><h2 className="arrivals-title text-left">DESIGNED TO LAST.</h2></div><p>ANIKA is a small studio with a generous idea of home: thoughtful objects, honest materials and spaces that feel like your own.</p></div><div className="about-values__grid">{values.map(([number, title, copy]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></div>
    </section>
  )
}

// A TikTok-style studio feed. It stays fast and self-contained with the local image
// set, while the profile and each post still lead visitors to the real account.
function Workshop() {
  const [liked, setLiked] = useState<number[]>([])

  const toggleLike = (index: number) => {
    setLiked((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index])
  }

  return (
    <section id="wood-work" className="social-feed-section relative px-6 py-24 md:px-8 md:py-32">
      <div className="mx-auto max-w-[1500px]">
        <div className="social-feed__head">
          <div>
            <p className="social-feed__eyebrow">LATEST / @anikafurniture</p>
            <h2 className="arrivals-title social-feed__title">ANIKA ON TIKTOK</h2>
            <p className="social-feed__intro">Short stories from the bench, the showroom and the homes our pieces become part of.</p>
          </div>
          <a href="https://www.tiktok.com/@anikafurniture" target="_blank" rel="noreferrer" className="social-feed__profile">
            <span className="social-feed__profile-mark">@</span>
            <span><strong>@anikafurniture</strong><small>Follow the making</small></span>
            <ExternalLink size={16} />
          </a>
        </div>
        <div className="social-feed__grid">
          {workshopCaptions.map(([image, label], index) => {
            const isLiked = liked.includes(index)
            return (
              <article key={label} className="social-post group">
                <img src={image} alt={label} className="social-post__image" />
                <div className="social-post__wash" />
                <div className="social-post__topline"><span className="social-post__pill">ANIKA / FYP</span><span>0{index + 1}</span></div>
                <button type="button" className="social-post__play" aria-label={`Play ${label}`}><Play size={20} fill="currentColor" /></button>
                <div className="social-post__copy"><span className="social-post__label">{label}</span><p>Made slowly. Made to stay.</p></div>
                <div className="social-post__actions">
                  <button type="button" onClick={() => toggleLike(index)} className={isLiked ? 'is-liked' : ''} aria-label={isLiked ? 'Unlike post' : 'Like post'}><Heart size={18} fill={isLiked ? 'currentColor' : 'none'} /><small>{isLiked ? 'Liked' : 'Like'}</small></button>
                  <button type="button" aria-label="Comment on post"><MessageCircle size={18} /><small>Talk</small></button>
                  <button type="button" aria-label="Save post"><Bookmark size={18} /><small>Save</small></button>
                  <button type="button" aria-label="Share post"><Share2 size={18} /><small>Share</small></button>
                </div>
                <div className="social-post__progress"><span /></div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Contact() {
  const [form, setForm] = useState({ name: '', email: '', category: '', details: '' })
  const [sent, setSent] = useState(false)

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.name.trim() || !form.email.trim()) return
    setSent(true)
  }

  return (
    <section id="contact" className="contact-section relative scroll-mt-24 px-6 py-20 md:px-8 md:py-28">
      <div className="contact-shell mx-auto grid max-w-[1500px] lg:grid-cols-[.9fr_1.1fr]">
        <div className="contact-aside">
          <ParticleHeadline text="CONTACT US" mode="assemble" maxFontSize={76} weight={500} palette="light" className="contact-title-particle" />
          <p className="contact-supporting">{contact.supporting} Tell us what you&rsquo;re building, and the studio will help you find the right material, scale and finish.</p>
          <div className="contact-details">
            <a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`} className="contact-detail"><Phone size={17} /><span><small>Call the studio</small>{contact.phone}</span><ArrowUpRight size={15} /></a>
            <a href={`mailto:${contact.email}`} className="contact-detail"><Mail size={17} /><span><small>Write to us</small>{contact.email}</span><ArrowUpRight size={15} /></a>
            <div className="contact-detail"><MapPin size={17} /><span><small>Find us</small>{contact.location}</span></div>
            <div className="contact-detail"><Clock3 size={17} /><span><small>Studio hours</small>{contact.hours}</span></div>
          </div>
          <div className="contact-aside__note"><CheckCircle2 size={17} /><span>Tell us what you&rsquo;re imagining. We&rsquo;ll help shape the first sketch.</span></div>
        </div>
        <form onSubmit={submit} className="contact-form-card">
          <div className="contact-form-card__head"><div><p className="section-kicker">Private showroom / Addis Ababa</p><h3>Bring us your space.</h3></div><span>01—04</span></div>
          <div className="grid gap-5 sm:grid-cols-2">
            {(['name', 'email'] as const).map((field) => (
              <label key={field} className="contact-field text-xs text-stone-500 capitalize">
                {field}
                <input
                  required
                  type={field === 'email' ? 'email' : 'text'}
                  value={form[field]}
                  onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                  className="mt-2 w-full border-b border-stone-900/20 bg-transparent py-3 outline-none focus:border-[#b53029]"
                />
              </label>
            ))}
          </div>
          <label className="contact-field mt-6 block text-xs text-stone-500">
            Furniture Category
            <select
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              className="mt-2 w-full appearance-none border-b border-stone-900/20 bg-transparent py-3 outline-none focus:border-[#b53029]"
            >
              <option>Choose a category</option>
              {furniture.map((item) => <option key={item.title}>{item.title}</option>)}
            </select>
          </label>
          <label className="contact-field mt-6 block text-xs text-stone-500">
            Project Details
            <textarea
              rows={4}
              value={form.details}
              onChange={(event) => setForm({ ...form, details: event.target.value })}
              className="mt-2 w-full border-b border-stone-900/20 bg-transparent py-3 outline-none focus:border-[#b53029]"
            />
          </label>
          <button type="submit" className="contact-submit mt-8 inline-flex items-center gap-2 rounded-sm bg-[#b53029] px-6 py-3 text-[10px] tracking-widest text-white uppercase transition hover:bg-stone-900">
            <Send size={14} /> Send Inquiry
          </button>
          {sent && <p className="contact-success mt-4 text-xs text-stone-600"><CheckCircle2 size={15} /> Thank you — we will be in touch shortly.</p>}
        </form>
      </div>
      <div className="contact-map-card mx-auto max-w-[1500px]">
        <div className="contact-map-card__copy"><p className="section-kicker">Visit the studio</p><h3>Come see the material in person.</h3><p>{contact.location}<br />{contact.hours}</p><a href={contact.mapUrl} target="_blank" rel="noreferrer" className="contact-map-card__link"><MapPin size={15} /> Open the address in Maps <ExternalLink size={14} /></a></div>
        <iframe title="ANIKA studio location" loading="lazy" src="https://www.google.com/maps?q=Addis%20Ababa%2C%20Ethiopia&output=embed" />
      </div>
    </section>
  )
}

function Footer() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const groups: Array<[string, string[]]> = [
    ['Brand Story', ['ANIKA Furniture & Woodwork']],
    ['Quick Links', ['About', 'Furniture', 'Contact']],
    ['Categories', ['Sofas', 'Beds', 'Dining', 'Tables']],
  ]
  return (
    <footer className="site-footer relative px-6 py-8 md:px-8 md:py-12">
      <div className="site-footer__panel mx-auto max-w-[1500px]">
        <div className="site-footer__top">
          <a href="/" className="site-footer__brand" aria-label="ANIKA home"><img src="/images/logow-removebg-preview.png" alt="ANIKA" /><span>Furniture &amp; Woodwork</span></a>
          <p>Objects with a point of view, made for the way you live.</p>
          <div className="site-footer__socials"><a href="https://www.tiktok.com/@anikafurniture" target="_blank" rel="noreferrer" aria-label="ANIKA on TikTok"><span>TK</span></a><a href="https://www.instagram.com/anikafurniture" target="_blank" rel="noreferrer" aria-label="ANIKA on Instagram"><AtSign size={17} /></a><a href="/contact" aria-label="Contact ANIKA"><ArrowUpRight size={17} /></a></div>
        </div>
        <div className="site-footer__links">
        {groups.map(([title, links]) => (
          <div key={title} className="site-footer__group">
            <h3>{title}</h3>
            {links.map((link) => <a href={link === 'About' ? '/about' : link === 'Furniture' ? '/furniture' : link === 'Contact' ? '/contact' : '/'} key={link}>{link}</a>)}
          </div>
        ))}
        <div className="site-footer__group site-footer__newsletter">
          <h3>Newsletter</h3>
          <form
            className="mt-5 flex border-b border-white/20"
            onSubmit={(event) => { event.preventDefault(); if (email.trim()) setSubscribed(true) }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email"
              aria-label="Your email"
              className="w-full bg-transparent py-3 text-white outline-none placeholder:text-white/50"
            />
            <button type="submit" aria-label="Subscribe" className="mt-3 text-white/60 transition hover:text-white">
              <ArrowUpRight size={18} />
            </button>
          </form>
          {subscribed && <p className="mt-3 text-xs text-white/70">Thanks for subscribing.</p>}
        </div>
        </div>
        <div className="site-footer__contact-strip flex flex-wrap items-center gap-3">
          <a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}><Phone size={14} /><span>Call <strong>{contact.phone}</strong></span></a>
          <a href={`mailto:${contact.email}`}><Mail size={14} /><span>Email <strong>{contact.email}</strong></span></a>
          <a href={contact.mapUrl} target="_blank" rel="noreferrer"><MapPin size={14} /><span>Visit <strong>{contact.location}</strong></span></a>
        </div>
        <div className="site-footer__bottom flex flex-wrap items-center justify-between gap-4 pt-6 text-[10px] tracking-widest uppercase">
          <p>© {new Date().getFullYear()} NIKA Furniture &amp; Wood Work</p><p>{contact.location}</p><a href="/">Back to top ↑</a>
        </div>
      </div>
    </footer>
  )
}

function PageIntro({ kicker, title, copy }: { kicker: string; title: string; copy: string }) {
  return (
    <section className="page-intro px-6 pb-10 pt-32 md:px-8 md:pb-16 md:pt-44">
      <div className="mx-auto max-w-[1280px]">
        <p className="section-kicker">{kicker}</p>
        <h1 className="arrivals-title page-intro__title text-left">{title}</h1>
        <p className="page-intro__copy">{copy}</p>
      </div>
    </section>
  )
}

function PageContent({ page }: { page: Page }) {
  if (page === 'furniture') {
    return <><FurnitureLanding /><FurnitureCatalog /><NewArrivals /><Contact /></>
  }
  if (page === 'about') {
    return <><PageIntro kicker="The studio" title="ABOUT ANIKA" copy="A furniture studio rooted in material, proportion and the quiet pleasure of making something properly." /><Craftsmanship /><AboutValues /></>
  }
  if (page === 'contact') {
    return <><PageIntro kicker="The next piece" title="CONTACT" copy="Bring us a room, a sketch or simply an idea. We will help you find its shape." /><Contact /></>
  }
  return <><Hero /><Signature preview /><NewArrivals /><Contact /><Workshop /></>
}

export function App() {
  const [introComplete, setIntroComplete] = useState(false)
  const [page, setPage] = useState<Page>(() => pageFromPath())

  useEffect(() => {
    const complete = () => setIntroComplete(true)
    window.addEventListener(PARTICLE_INTRO_COMPLETE, complete)
    return () => window.removeEventListener(PARTICLE_INTRO_COMPLETE, complete)
  }, [])

  useEffect(() => {
    const syncPage = () => setPage(pageFromPath())
    window.addEventListener('popstate', syncPage)
    return () => window.removeEventListener('popstate', syncPage)
  }, [])

  return (
    <div className={`site-shell text-stone-900${introComplete ? ' is-ready' : ''}`}>
      <BrandCursor />
      <Header page={page} />
      <main><PageContent page={page} /></main>
      <Footer />
    </div>
  )
}
