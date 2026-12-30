import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { getHeroSlides } from '../data/api'
import type { HeroSlide } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { DustBackground } from './wood/DustBackground'
import { FILMS } from './wood/films/timing'
import { FurnitureFilms, picturesOnly } from './wood/FurnitureFilms'
import { prefersReducedMotion } from './wood/shared'
import { WoodFrame } from './wood/WoodFrame'

/** How long each photo or picture stays, in ms. */
const PHOTO_STAY = 6000
/** The first picture waits longer, because its film is about to begin. */
const FILM_WAIT = 14_000
/** Longest extra time a slide waits for a mouse resting on the words, in ms. */
const MOUSE_WAIT = 3000

/** True while the opening logo animation covers the page. */
function useIntroPlaying() {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const read = () => setPlaying(root.classList.contains('intro-playing'))
    read()
    const observer = new MutationObserver(read)
    observer.observe(root, { attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return playing
}

/**
 * Short 3D films that follow each other, with the headline and buttons beside them.
 * Phones can swipe. A film holds its last picture a moment longer under a mouse on the words, and
 * for as long as someone is on the buttons with the keyboard. Until the films are there (and on slow lines always)
 * a picture of each piece stands in their place. Devices that cannot show 3D get the shop's photos instead.
 */
export function HeroSlider() {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const mouseOn = useRef(false)
  const keyboardOn = useRef(false)
  const [films, setFilms] = useState<'loading' | 'ready' | 'failed'>('loading')
  const introPlaying = useIntroPlaying()
  const touchX = useRef<number | null>(null)
  // index.html shows the first words already; only the next ones move in.
  const moved = useRef(false)
  const [photos, setPhotos] = useState<HeroSlide[]>([])
  useEffect(() => {
    if (films === 'failed') getHeroSlides().then(setPhotos, () => undefined)
  }, [films])

  const showFilms = !photos.length
  const count = showFilms ? FILMS.length : photos.length
  const words = showFilms ? t.home.films[FILMS[index].id] : { title: pick(photos[index % count].title), lead: pick(photos[index % count].lead) }
  const go = (step: number) => {
    moved.current = true
    setIndex((current) => (current + step + count) % count)
  }
  const stay = films === 'ready' ? FILMS[index].seconds * 1000 : films === 'loading' && !moved.current && !picturesOnly() ? FILM_WAIT : PHOTO_STAY

  useEffect(() => {
    if (introPlaying || prefersReducedMotion()) return undefined
    let shown = 0
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      if (!document.hidden) shown += Math.min(now - last, 1000)
      last = now
      if (shown < stay || keyboardOn.current || (mouseOn.current && shown < stay + MOUSE_WAIT)) return
      // Stopped here: a busy phone could count twice before the next film begins, and jump over it.
      window.clearInterval(timer)
      moved.current = true
      setIndex((current) => (current + 1) % count)
    }, 200)
    return () => window.clearInterval(timer)
  }, [index, introPlaying, films, count, stay])

  return (
    <WoodFrame>
      <section
        aria-label={t.home.slideshow}
        className="workshop-dark hero"
        onTouchStart={(event) => {
          touchX.current = event.touches[0].clientX
        }}
        onTouchEnd={(event) => {
          const moved = event.changedTouches[0].clientX - (touchX.current ?? 0)
          touchX.current = null
          if (Math.abs(moved) > 50) go(moved < 0 ? 1 : -1)
        }}
      >
        {showFilms ? (
          <div className="absolute inset-0 -z-20">
            <div className="hero-stage">
              <FurnitureFilms index={index} playing={!introPlaying} label={t.home.films[FILMS[index % FILMS.length].id].alt} onReady={() => setFilms('ready')} onFail={() => setFilms('failed')} />
            </div>
            <p className="hero-note">{t.home.filmNote}</p>
          </div>
        ) : (
          <>
            {photos.map((item, i) => (
              <div key={item.id} aria-hidden="true" className={`absolute inset-0 -z-20 transition-opacity duration-[1400ms] ease-in-out ${i === index % count ? 'opacity-100' : 'opacity-0'}`}>
                <Img photo={item.photo} alt="" eager={i === 0} className="h-full w-full object-cover" />
              </div>
            ))}
            {/* Shade only where the words are, so the furniture stays bright. */}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/45 via-45% to-transparent to-80% lg:bg-gradient-to-tr lg:from-night/90 lg:via-night/40 lg:via-35% lg:to-transparent lg:to-60%" />
          </>
        )}

        <DustBackground inside />

        <div className="hero-words">
          <div
            className="hero-column"
            onPointerEnter={(event) => {
              mouseOn.current = event.pointerType === 'mouse'
            }}
            onPointerLeave={() => {
              mouseOn.current = false
            }}
            onFocus={(event) => {
              keyboardOn.current = event.target.matches(':focus-visible')
            }}
            onBlur={() => {
              keyboardOn.current = false
            }}
          >
            <div key={index} className={moved.current ? 'animate-fade-up' : ''}>
              <h1 className="h-display wood-light hero-title">{words.title}</h1>
              <p className="lead on-photo mt-4 max-w-md flat:!mt-2 text-white">{words.lead}</p>
            </div>
            <div className="hero-buttons">
              <Link to="/showroom" className="btn btn-primary">
                {t.home.heroShowroom} <ArrowRight size={18} />
              </Link>
              <Link to="/contact" className="btn btn-glass">
                {t.nav.cta}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </WoodFrame>
  )
}
