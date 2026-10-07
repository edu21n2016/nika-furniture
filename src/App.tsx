import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { FloatingContact } from './components/FloatingContact'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { DustBackground } from './components/particles/DustBackground'
import { IntroSplash } from './components/particles/IntroSplash'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Product } from './pages/Product'
import { Showroom } from './pages/Showroom'
import { Videos } from './pages/Videos'

function Layout() {
  const { pathname } = useLocation()

  // New page → start at the top. Filter changes (?room=) keep the scroll position.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <div id="top" className="flex min-h-svh flex-col">
      {/* Wood dust drifts under every page; all content sits on a layer above it. */}
      <DustBackground />
      <IntroSplash />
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
