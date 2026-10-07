import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react'
import { getRooms } from '../data/api'
import type { Lang } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'
import { Img } from './Img'

function LanguageSwitch({ light = false }: { light?: boolean }) {
  const { lang, setLang, t } = useLanguage()
  const options: Array<[Lang, string]> = [['en', 'EN'], ['am', 'አማ']]
  return (
    <div role="group" aria-label={t.nav.language} className={`flex rounded-ui border p-0.5 text-xs font-medium ${light ? 'border-white/30' : 'border-ink/10'}`}>
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={lang === value}
          onClick={() => setLang(value)}
          className={`h-8 min-w-[2.5rem] rounded-ui px-2.5 transition ${
            lang === value ? (light ? 'bg-white text-ink' : 'bg-ink text-white') : light ? 'text-white/80 hover:text-white' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function Header() {
  const { t, pick } = useLanguage()
  const { pathname, key: locationKey } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [roomsOpen, setRoomsOpen] = useState(false)
  const closeTimer = useRef<number | undefined>(undefined)
  const { data: rooms } = useApi(getRooms)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close any open menu when the page changes.
  useEffect(() => {
    setMenuOpen(false)
    setRoomsOpen(false)
  }, [locationKey])

  useEffect(() => {
    if (!menuOpen && !roomsOpen) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setRoomsOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    if (menuOpen) document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen, roomsOpen])

  // Over the home hero the bar is transparent with light text; everywhere else it is solid.
  const overHero = pathname === '/' && !scrolled && !menuOpen && !roomsOpen
  const links = [
    { to: '/showroom', label: t.nav.showroom },
    { to: '/videos', label: t.nav.videos },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ]
  // Text links with a thin underline that draws in on hover and stays on the current page.
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex h-10 items-center px-4 text-[13px] font-medium transition-colors after:absolute after:inset-x-4 after:bottom-1.5 after:h-px after:origin-left after:transition-transform after:duration-300 ${
      isActive ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'
    } ${overHero ? `after:bg-white ${isActive ? 'text-white' : 'text-white/85 hover:text-white'}` : `after:bg-brand ${isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}`

  const openRooms = () => {
    window.clearTimeout(closeTimer.current)
    setRoomsOpen(true)
  }
  const closeRoomsSoon = () => {
    closeTimer.current = window.setTimeout(() => setRoomsOpen(false), 150)
  }

  return (
    <>
      <a href="#main" className="sr-only-focusable fixed left-4 top-4 z-[70] rounded-ui bg-ink px-4 py-2 text-sm text-white">
        {t.nav.skip}
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300 ${
          overHero ? 'border-b border-transparent bg-transparent' : 'border-b border-ink/[.06] bg-cream/90 shadow-[0_8px_30px_-20px_rgba(28,25,23,.25)] backdrop-blur-xl'
        }`}
      >
        <nav className="container-site flex h-[72px] items-center justify-between gap-6 lg:h-20">
          <Link to="/" aria-label="ANIKA — home" className="shrink-0">
            <img src="/media/logo-mark.webp" alt="ANIKA Furniture & Wood Work" width={56} height={48} className="h-11 w-auto rounded-md lg:h-12" />
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {links.map((link) =>
              link.to === '/showroom' ? (
                <div key={link.to} className="relative flex items-center" onMouseEnter={openRooms} onMouseLeave={closeRoomsSoon}>
                  <NavLink to={link.to} className={linkClass}>
                    {link.label}
                  </NavLink>
                  <button
                    type="button"
                    aria-label={t.nav.browseRooms}
                    aria-expanded={roomsOpen}
                    aria-controls="rooms-menu"
                    onClick={() => setRoomsOpen((open) => !open)}
                    className={`-ml-3 grid h-10 w-8 place-items-center rounded-ui ${overHero ? 'text-white/85' : 'text-ink-soft'}`}
                  >
                    <ChevronDown size={14} className={`transition-transform ${roomsOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              ) : (
                <NavLink key={link.to} to={link.to} className={linkClass}>
                  {link.label}
                </NavLink>
              ),
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/showroom#search"
              aria-label={t.nav.search}
              title={t.nav.search}
              className={`grid h-10 w-10 place-items-center rounded-ui border transition ${overHero ? 'border-white/30 text-white hover:bg-white/10' : 'border-ink/10 text-ink hover:border-ink/40'}`}
            >
              <Search size={18} />
            </Link>
            <LanguageSwitch light={overHero} />
            <Link to="/contact" className={`btn btn-sm hidden lg:inline-flex ${overHero ? 'btn-light' : 'btn-primary'}`}>
              {t.nav.cta}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className={`grid h-10 w-10 place-items-center rounded-ui border transition lg:hidden ${overHero ? 'border-white/30 text-white' : 'border-ink/10 text-ink'}`}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {/* Rooms dropdown (desktop). */}
        {roomsOpen && rooms && (
          <div id="rooms-menu" onMouseEnter={openRooms} onMouseLeave={closeRoomsSoon} className="hidden border-t border-ink/[.06] bg-cream/95 backdrop-blur-xl lg:block">
            <div className="container-site grid animate-fade-in grid-cols-[1fr_3fr] gap-10 py-8">
              <div className="flex flex-col justify-between">
                <div>
                  <p className="kicker">{t.nav.browseRooms}</p>
                  <p className="mt-3 max-w-xs text-sm leading-6 text-ink-muted">{t.showroom.lead}</p>
                </div>
                <Link to="/showroom" className="link-arrow">
                  {t.nav.allPieces} <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {rooms.map((room) => (
                  <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="group">
                    <div className="media-frame media-zoom aspect-[4/3]">
                      <Img photo={room.cover} alt="" sizes="20vw" />
                    </div>
                    <p className="mt-3 font-display text-xl text-ink transition group-hover:text-brand">{pick(room.name)}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile menu. */}
      {menuOpen && (
        <div id="mobile-menu" className="fixed inset-0 z-40 overflow-y-auto bg-cream pt-[72px] lg:hidden">
          <div className="container-site animate-fade-up pb-10 pt-6">
            <nav className="flex flex-col">
              {[{ to: '/', label: t.nav.home }, ...links].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => `flex items-center justify-between border-b border-ink/[.08] py-4 font-display text-3xl ${isActive ? 'text-brand' : 'text-ink'}`}
                >
                  {link.label}
                  <ArrowRight size={18} className="text-ink-muted" />
                </NavLink>
              ))}
            </nav>
            {rooms && (
              <div className="mt-8">
                <p className="kicker">{t.nav.browseRooms}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {rooms.map((room) => (
                    <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="chip">
                      {pick(room.name)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-10">
              <ContactActions channels={['call', 'telegram', 'whatsapp']} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
