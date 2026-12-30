import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowRight, ChevronDown, Menu, Moon, Sun, X } from 'lucide-react'
import { getRooms } from '../data/api'
import type { Lang } from '../data/types'
import { useApi } from '../hooks/useApi'
import { useTheme } from '../hooks/useTheme'
import { useLanguage } from '../i18n'
import { HOME_ROOMS } from '../lib/homePlaces'
import { ContactActions } from './ContactActions'
import { HeaderSearch } from './HeaderSearch'
import { Img } from './Img'

const LANGUAGES: { code: Lang; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'am', short: 'አማ', name: 'አማርኛ' },
]

/** Both languages side by side, the current one filled. */
export function LanguageSwitch() {
  const { t, lang, setLang } = useLanguage()
  return (
    <div role="group" aria-label={t.nav.language} className="flex h-11 items-center rounded-ui border border-ink/15 p-[3px]">
      {LANGUAGES.map(({ code, short, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-label={`${short} ${name}`}
          title={name}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`relative h-full min-w-10 rounded-[1px] after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] px-2 font-label text-sm font-semibold transition-colors ${lang === code ? 'bg-ink text-page' : 'text-ink-soft hover:text-accent'}`}
        >
          {short}
        </button>
      ))}
    </div>
  )
}

/** Shows the theme it switches to: a moon in light mode, a sun in dark mode. */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const { t } = useLanguage()
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? t.nav.lightMode : t.nav.darkMode
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={`btn-icon text-ink hover:bg-mist hover:text-accent ${className}`}>
      {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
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

  // The keyboard must not walk behind the open phone menu.
  useEffect(() => {
    if (!menuOpen) return undefined
    const behind = document.querySelectorAll<HTMLElement>('#main, footer, .floating-contact, .bottom-bar')
    behind.forEach((part) => (part.inert = true))
    return () => behind.forEach((part) => (part.inert = false))
  }, [menuOpen])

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
      <a href="#main" className="sr-only-focusable fixed left-4 top-4 z-[70] rounded-ui bg-night px-4 py-2 text-sm text-white">
        {t.nav.skip}
      </a>
      <header className="fixed inset-x-0 top-0 z-50">
        {/* White only behind the bar itself, so the glass menu below can show the page through it. */}
        <div className={`border-b border-[#8e562c]/20 bg-page transition-shadow duration-300 dark:border-[#f3d9b4]/15 ${scrolled && !menuOpen ? 'shadow-[0_10px_30px_-18px_rgba(22,22,22,.35)]' : ''}`}>
          <nav className="container-site relative flex h-[72px] items-center justify-between gap-6 lg:h-20">
            {/* Light/dark sits with the logo, so the right side is not crowded. */}
            <div className="flex items-center gap-1 min-[350px]:gap-2 lg:gap-3 xl:flex-1">
              <Link to="/" aria-label="ANIKA — home" className="shrink-0">
                <img src="/media/logo-mark.webp" alt="ANIKA Furniture & Wood Work" width={56} height={48} className="logo-mark h-11 w-auto lg:h-12" />
              </Link>
              {/* Very narrow phones have it in the menu instead. */}
              <ThemeSwitch className="hidden min-[350px]:grid" />
            </div>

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
                      className="relative -ml-4 grid h-11 w-8 place-items-center rounded-ui text-ink-soft after:absolute after:-right-3 after:inset-y-0 after:left-0 after:content-['']"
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

            <div className="flex items-center gap-1.5 sm:gap-3 lg:relative xl:static xl:flex-1 xl:justify-end">
              <LanguageSwitch />
              <HeaderSearch />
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
        </div>

        {/* Rooms dropdown (desktop): a floating sheet of clear glass. The gap above it still counts as the menu. */}
        {roomsOpen && rooms && <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden animate-fade-in bg-[#1c0e07]/40 lg:block" />}
        {roomsOpen && rooms && (
          <div id="rooms-menu" onMouseEnter={openRooms} onMouseLeave={closeRoomsSoon} className="hidden px-10 pt-5 lg:block">
            <div className="glass-sheet mx-auto grid max-w-[1516px] animate-fade-in grid-cols-[minmax(0,1fr)_minmax(0,3.6fr)] gap-10 p-7 xl:px-16 xl:py-8">
              <div className="flex flex-col items-start justify-between gap-8">
                <p className="h-display text-4xl font-extrabold text-[#3b1f0e] dark:text-ink xl:text-[2.75rem]">{t.nav.browseRooms}</p>
                <Link to="/showroom" className="btn btn-primary">
                  {t.nav.allPieces} <ArrowRight size={18} />
                </Link>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {rooms.slice(0, HOME_ROOMS).map((room) => (
                  <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="room-tile group">
                    <Img photo={room.cover} alt="" sizes="22vw" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-soft group-hover:scale-105" />
                    <span className="relative flex w-full items-end justify-between gap-2 px-4 pb-4 pt-16">
                      <span className="h-title on-photo text-xl font-bold">{pick(room.name)}</span>
                      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-ui rounded-tr-[12px] bg-brand">
                        <ArrowRight size={18} />
                      </span>
                    </span>
                  </Link>
                ))}
                {rooms.length > HOME_ROOMS && (
                  <div className="col-span-full flex flex-wrap gap-2">
                    {rooms.slice(HOME_ROOMS).map((room) => (
                      <Link key={room.slug} to={`/showroom?room=${room.slug}`} className="chip bg-card">
                        {pick(room.name)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile menu. */}
      {menuOpen && (
        <div id="mobile-menu" className="fixed inset-0 z-40 overflow-y-auto bg-page pt-[72px] lg:hidden">
          <div className="container-site animate-fade-up pb-10 pt-6">
            <nav className="flex flex-col">
              {[{ to: '/', label: t.nav.home }, ...links].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => `flex items-center justify-between border-b border-ink/[.08] py-4 h-title text-2xl ${isActive ? 'text-accent' : 'text-ink'}`}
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
            <ThemeSwitch className="mt-6 border border-ink/15 min-[350px]:hidden" />
            <div className="mt-10">
              <ContactActions channels={['call', 'telegram', 'whatsapp']} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
