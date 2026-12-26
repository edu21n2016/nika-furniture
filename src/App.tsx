import { useEffect, useRef } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { FloatingContact } from './components/FloatingContact'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { DustBackground } from './components/wood/DustBackground'
import { WoodIntro } from './components/wood/WoodIntro'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Product } from './pages/Product'
import { Showroom } from './pages/Showroom'
import { Videos } from './pages/Videos'

function Layout() {
  const { pathname, hash, key } = useLocation()
  const back = useNavigationType() === 'POP'
  const places = useRef(new Map<string, number>())

  // New page → start at the top. The Back button returns to the same place, so a long showroom is not started again.
  // A link to a part of a page (#order) goes to that part. Filter changes (?room=) keep the scroll position.
  useEffect(() => {
    const saved = back ? places.current.get(key) : undefined
    const part = saved === undefined && hash ? document.getElementById(hash.slice(1)) : null
    if (part) {
      part.scrollIntoView({ behavior: 'instant', block: 'start' })
      return undefined
    }
    const top = saved ?? 0
    window.scrollTo({ top, behavior: 'instant' })
    // The page may still be growing: once more when its content is there.
    const frame = top ? requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' })) : 0
    return () => cancelAnimationFrame(frame)
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  // Remember the place on each page. The delay skips the jump when the page is just being replaced.
  useEffect(() => {
    let timer: number | undefined
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => places.current.set(key, window.scrollY), 100)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [key])

  return (
    // Product pages have a fixed contact bar on phones; leave room for it under the footer.
    <div id="top" className={`flex min-h-svh flex-col ${pathname.startsWith('/showroom/') ? 'pb-[73px] lg:pb-0' : ''}`}>
      <DustBackground faint={pathname.startsWith('/showroom/')} />
      <WoodIntro />
      <Header />
      <main id="main" className="relative z-10 flex-1">
        <Outlet />
      </main>
      <Footer />
      <FloatingContact />
    </div>
  )
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="showroom" element={<Showroom />} />
        <Route path="showroom/:slug" element={<Product />} />
        <Route path="videos" element={<Videos />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        {/* Old links from the first version of the site. */}
        <Route path="furniture" element={<Navigate to="/showroom" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
