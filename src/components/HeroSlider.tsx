import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { HeroSlide } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { DustBackground } from './wood/DustBackground'
import { FILMS } from './wood/films/timing'
import { FurnitureFilms } from './wood/FurnitureFilms'
import { prefersReducedMotion } from './wood/shared'
import { WoodFrame } from './wood/WoodFrame'

/** How long each photo stays, in ms. */
const PHOTO_STAY = 6000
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
 * for as long as someone is on the buttons with the keyboard. Devices that cannot show 3D get the photos instead.
 */
export function HeroSlider({ photos }: { photos: HeroSlide[] }) {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const mouseOn = useRef(false)
  const keyboardOn = useRef(false)
  const [films, setFilms] = useState<'loading' | 'ready' | 'failed'>('loading')
  const introPlaying = useIntroPlaying()
  const touchX = useRef<number | null>(null)

  const showFilms = films !== 'failed'
  const count = showFilms ? FILMS.length : photos.length
  const words = showFilms || !photos.length ? t.home.films[FILMS[showFilms ? index : 0].id] : { title: pick(photos[index].title), lead: pick(photos[index].lead) }
  const go = (step: number) => setIndex((current) => (current + step + count) % count)
  const stay = showFilms ? FILMS[index].seconds * 1000 : PHOTO_STAY

  useEffect(() => {
    if (introPlaying || films === 'loading' || prefersReducedMotion()) return undefined
    let shown = 0
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      if (!document.hidden) shown += Math.min(now - last, 1000)
      last = now
      if (shown < stay || keyboardOn.current || (mouseOn.current && shown < stay + MOUSE_WAIT)) return
      setIndex((current) => (current + 1) % count)
    }, 200)
    return () => window.clearInterval(timer)
  }, [index, introPlaying, films, count, stay])

  return (
    <WoodFrame>
      <section
        aria-label={t.home.slideshow}
        className="workshop-dark relative isolate flex h-[calc(100svh-132px)] max-h-[640px] min-h-[540px] items-end sm:max-lg:max-h-[700px] flat:!h-[calc(100svh-118px)] flat:!min-h-[250px] flat:!items-center overflow-hidden text-white lg:items-center lg:aspect-video lg:h-auto lg:max-h-[calc(100svh-156px)] lg:min-h-[480px] lg:w-full"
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
            <div className="absolute inset-x-0 top-6 h-[42%] sm:max-lg:h-[52%] flat:!inset-y-0 flat:!left-auto flat:!h-full flat:!w-[56%] lg:inset-y-0 lg:left-auto lg:h-full lg:w-[64%]">
              <FurnitureFilms index={index} playing={!introPlaying} label={t.home.films[FILMS[index % FILMS.length].id].alt} onReady={() => setFilms('ready')} onFail={() => { setIndex(0); setFilms('failed') }} />
            </div>
            <p className="absolute left-5 top-4 max-w-[70%] text-xs text-white/75 flat:!bottom-3 flat:!left-auto flat:!right-24 flat:!top-auto lg:bottom-5 lg:left-auto lg:right-8 lg:top-auto lg:text-sm">{t.home.filmNote}</p>
          </div>
        ) : (
          <>
            {photos.map((item, i) => (
              <div key={item.id} aria-hidden="true" className={`absolute inset-0 -z-20 transition-opacity duration-[1400ms] ease-in-out ${i === index ? 'opacity-100' : 'opacity-0'}`}>
                <Img photo={item.photo} alt="" eager={i === 0} className="h-full w-full object-cover" />
              </div>
            ))}
            {/* Shade only where the words are, so the furniture stays bright. */}
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/45 via-45% to-transparent to-80% lg:bg-gradient-to-tr lg:from-night/90 lg:via-night/40 lg:via-35% lg:to-transparent lg:to-60%" />
          </>
        )}

        <DustBackground inside />

        <div className="px-5 pb-12 sm:px-10 sm:pb-12 flat:!pb-0 lg:px-16 lg:pb-0">
          <div
            className="max-w-xl flat:!max-w-[46vw] lg:max-w-[23rem] xl:max-w-xl"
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
            <div key={index} className="animate-fade-up">
              <h1 className="h-display wood-light text-[2.05rem] sm:text-6xl flat:!text-3xl lg:text-[2.75rem] xl:text-6xl">{words.title}</h1>
              <p className="lead on-photo mt-4 max-w-md flat:!mt-2 text-white">{words.lead}</p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3 flat:!mt-4 lg:mt-9">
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
