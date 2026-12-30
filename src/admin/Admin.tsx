import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ExternalLink, LogOut } from 'lucide-react'
import { CrashGuard } from '../components/CrashGuard'
import { LanguageSwitch, ThemeSwitch } from '../components/Header'
import { NotFound } from '../pages/NotFound'
import { getMe, troubleOf, type Trouble } from './api'
import { HomePage } from './HomePage'
import { RoomForm, SlideForm } from './HomePhotoForm'
import { LogInAgain } from './LogInAgain'
import { NewsProvider, useNews } from './news'
import { OrdersPage } from './OrdersPage'
import { OverviewPage } from './OverviewPage'
import { useAdminText } from './parts'
import { forgetDrafts } from './drafts'
import { PieceForm } from './PieceForm'
import { PieceList } from './PieceList'
import { RoomList } from './RoomList'
import { ShopForm } from './ShopForm'
import type { Me } from './types'
import { VideoForm } from './VideoForm'
import { VideoList } from './VideoList'

/** Tells the other open tabs that somebody logged out. */
const LOGOUT = 'anika-logout'
function leaveEverywhere() {
  forgetDrafts()
  const channel = new BroadcastChannel(LOGOUT)
  channel.postMessage('out')
  channel.close()
}

function Shell({ me, children }: { me: Me; children: ReactNode }) {
  const a = useAdminText()
  const { pathname } = useLocation()
  const { news } = useNews()
  const tabsRef = useRef<HTMLElement>(null)
  // On phones the tabs slide sideways: the open one is always in view.
  useEffect(() => {
    const tabs = tabsRef.current
    const open = tabs?.querySelector<HTMLElement>('[aria-current="page"]')
    if (tabs && open) tabs.scrollLeft += open.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - open.offsetWidth) / 2
  }, [pathname, a])
  const small = 'inline-flex h-11 items-center gap-2 rounded-ui px-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-accent'
  return (
    <div className="flex min-h-svh flex-col bg-mist">
      <header className="border-b border-ink/10 bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
          <Link to="/admin" className="flex items-center py-2.5" aria-label={a.title}>
            <img src="/media/logo-mark.webp" alt="" width={56} height={48} className="logo-mark h-10 w-auto" />
          </Link>
          <nav ref={tabsRef} aria-label={a.title} className="order-last -mx-4 flex w-screen gap-1 overflow-x-auto border-t border-ink/10 px-3 [scrollbar-width:none] sm:-mx-6 lg:order-none lg:mx-0 lg:w-auto lg:border-0 lg:px-0">
            {[
              { to: '/admin', label: a.nav.overview, end: true },
              { to: '/admin/orders', label: a.nav.orders, end: false },
              { to: '/admin/furniture', label: a.nav.furniture, end: false },
              { to: '/admin/videos', label: a.nav.videos, end: false },
              { to: '/admin/home', label: a.nav.home, end: false },
              { to: '/admin/shop', label: a.nav.shop, end: false },
            ].map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `whitespace-nowrap border-b-[3px] px-3 py-3.5 text-[15px] font-semibold transition-colors lg:py-5 ${isActive ? 'border-brand text-ink' : 'border-transparent text-ink-muted hover:text-accent'}`}>
                {label}
                {to === '/admin/orders' && Boolean(news?.count) && (
                  <span className="ml-2 inline-grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 align-middle text-xs font-bold tabular-nums text-white">
                    {news!.count > 99 ? '99+' : news!.count}
                    <span className="sr-only"> {a.newOrders}</span>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <a href="/" target="_blank" rel="noreferrer" className={small} title={a.viewSite} aria-label={a.viewSite}>
              <ExternalLink size={18} /> <span className="hidden sm:max-lg:inline">{a.viewSite}</span>
            </a>
            <ThemeSwitch />
            <LanguageSwitch />
            {!me.local && (
              <a href="/cdn-cgi/access/logout" onClick={leaveEverywhere} className={small} title={a.logOut} aria-label={a.logOut}>
                <LogOut size={18} />
              </a>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-6 sm:px-6 sm:pt-9">
        {children}
      </main>
      <p className="px-4 py-4 text-center text-sm text-ink-muted">{me.local ? a.test : me.email}</p>
    </div>
  )
}

/** Everything the shop does itself. Loaded only when somebody opens /admin. */
export default function Admin() {
  const a = useAdminText()
  const { pathname } = useLocation()
  const [me, setMe] = useState<Me | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const ask = useCallback(() => {
    setTrouble(null)
    getMe().then(setMe, (error) => setTrouble(troubleOf(error)))
  }, [])
  // Access knows only the small letters, so /Admin is opened again as /admin.
  const wrongCase = !pathname.startsWith('/admin')
  useEffect(() => {
    if (wrongCase) window.location.replace(pathname.replace(/^\/admin/i, '/admin') + window.location.search)
    else ask()
  }, [ask, wrongCase]) // eslint-disable-line react-hooks/exhaustive-deps
  const out = useCallback(() => {
    setMe(null)
    setTrouble('out')
  }, [])
  useEffect(() => {
    const channel = new BroadcastChannel(LOGOUT)
    channel.onmessage = () => {
      out()
      forgetDrafts()
    }
    return () => channel.close()
  }, [out])
  // The browser keeps left pages to show them again with Back. Orders of customers must not come back that way after logging out,
  // so the page is emptied when it is left, and the login is asked again.
  useEffect(() => {
    const leave = () => flushSync(() => setMe(null))
    const back = (event: PageTransitionEvent) => event.persisted && ask()
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', back)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', back)
    }
  }, [ask])
  useEffect(() => {
    document.title = a.title
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [a.title, pathname])

  if (!me) {
    return (
      <div className="grid min-h-svh place-items-center bg-mist p-4">
        {trouble === 'out' ? (
          <LogInAgain />
        ) : trouble ? (
          <div className="text-center">
            <p className="lead">{a.trouble[trouble]}</p>
            <button type="button" onClick={ask} className="btn btn-primary mt-5">
              OK
            </button>
          </div>
        ) : (
          <span className="skeleton h-1.5 w-40 rounded-full" />
        )}
      </div>
    )
  }
  return (
    <NewsProvider onOut={out}>
      <Shell me={me}>
        <CrashGuard key={pathname}>
          <Routes>
            <Route index element={<OverviewPage />} />
            <Route path="furniture" element={<PieceList />} />
            <Route path="furniture/new" element={<PieceForm key="new" />} />
            <Route path="furniture/:id" element={<PieceForm key={pathname} />} />
            <Route path="furniture/categories" element={<RoomList />} />
            <Route path="furniture/categories/new" element={<RoomForm key="new" />} />
            <Route path="furniture/categories/:id" element={<RoomForm key={pathname} />} />
            <Route path="videos" element={<VideoList />} />
            <Route path="videos/new" element={<VideoForm key="new" />} />
            <Route path="videos/:id" element={<VideoForm key={pathname} />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="home" element={<HomePage />} />
            <Route path="home/slides/:id" element={<SlideForm key={pathname} />} />
            <Route path="shop" element={<ShopForm />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </CrashGuard>
      </Shell>
    </NewsProvider>
  )
}
