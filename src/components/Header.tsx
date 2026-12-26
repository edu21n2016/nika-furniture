import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowRight, ChevronDown, Globe, Menu, Search, X } from 'lucide-react'
import { getRooms } from '../data/api'
import type { Lang } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'
import { Img } from './Img'

/** One button that names the other language, so the choice is clear at a glance. */
function LanguageSwitch() {
  const { lang, setLang } = useLanguage()
  const other: Lang = lang === 'en' ? 'am' : 'en'
  return (
    <button
      type="button"
      lang={other}
      onClick={() => setLang(other)}
      className="flex h-11 items-center gap-2 rounded-ui px-3 font-label text-[15px] font-semibold text-ink transition-colors hover:bg-mist hover:text-brand"
    >
      <Globe size={19} aria-hidden="true" />
      {other === 'am' ? 'አማርኛ' : 'English'}
    </button>
  )
}

export function Header() {
  const { t, pick } = useLanguage()
  const { key: locationKey } = useLocation()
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

  const links = [
    { to: '/showroom', label: t.nav.showroom },
    { to: '/videos', label: t.nav.videos },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ]
  // Text links with a thin underline that draws in on hover and stays on the current page.
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex h-11 items-center px-4 text-base font-semibold transition-colors after:absolute after:bottom-0.5 after:left-4 after:h-[3px] after:w-6 after:origin-left after:rounded-tr-[3px] after:bg-brand after:transition-transform after:duration-300 ${
      isActive ? 'text-ink after:scale-x-100' : 'text-ink-soft after:scale-x-0 hover:text-ink hover:after:scale-x-100'
    }`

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
        className={`fixed inset-x-0 top-0 z-50 bg-white transition-shadow duration-300 ${scrolled && !menuOpen ? 'shadow-[0_10px_30px_-18px_rgba(22,22,22,.35)]' : ''}`}
      >
        <nav className="container-site flex h-[72px] items-center justify-between gap-6 lg:h-20">
          <Link to="/" aria-label="ANIKA — home" className="shrink-0">
            <img src="/media/logo-mark.webp" alt="ANIKA Furniture & Wood Work" width={56} height={48} className="h-11 w-auto lg:h-12" />
          </Link>

          <div className="hidden items-center gap-2 lg:flex">
            {/* Contact is the red button on wide screens, so it is not repeated here. */}
            {links.filter((link) => link.to !== '/contact').map((link) =>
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
                    className="-ml-4 grid h-11 w-8 place-items-center rounded-ui text-ink-soft"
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

          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-5">
            <Link
              to="/showroom#search"
              aria-label={t.nav.search}
              title={t.nav.search}
              className="btn-wood lg:px-4"
            >
              <Search size={19} strokeWidth={2.5} aria-hidden="true" />
              <span className="hidden lg:inline">{t.search.submit}</span>
            </Link>
            <LanguageSwitch />
            <Link to="/contact" className="btn btn-sm btn-primary hidden rounded-tr-[16px] lg:inline-flex">
              {t.nav.cta}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="btn-icon hover:bg-mist lg:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {/* Rooms dropdown (desktop). */}
        {roomsOpen && rooms && (
          <div id="rooms-menu" onMouseEnter={openRooms} onMouseLeave={closeRoomsSoon} className="hidden border-t border-ink/10 bg-white lg:block">
            <div className="container-site grid animate-fade-in grid-cols-[1fr_3fr] gap-10 py-8">
              <div className="flex flex-col justify-between">
                <div>
                  <p className="label">{t.nav.browseRooms}</p>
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
                    <p className="h-title mt-3 text-base transition-colors group-hover:text-brand">{pick(room.name)}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile menu. */}
      {menuOpen && (
        <div id="mobile-menu" className="fixed inset-0 z-40 overflow-y-auto bg-white pt-[72px] lg:hidden">
          <div className="container-site animate-fade-up pb-10 pt-6">
            <nav className="flex flex-col">
              {[{ to: '/', label: t.nav.home }, ...links].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => `flex items-center justify-between border-b border-ink/[.08] py-4 h-title text-2xl ${isActive ? 'text-brand' : 'text-ink'}`}
                >
                  {link.label}
                  <ArrowRight size={18} className="text-ink-muted" />
                </NavLink>
              ))}
            </nav>
            {rooms && (
              <div className="mt-8">
                <p className="label">{t.nav.browseRooms}</p>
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
