import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { HeroSlide } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { prefersReducedMotion } from './wood/shared'
import { WoodFrame } from './wood/WoodFrame'

/** How long each photo stays, in ms. */
const STAY = 6000

/**
 * Framed photos that fade into each other on their own, with the headline and buttons on a
 * soft shade. Phones can swipe. It waits while someone points at, touches or tabs to the
 * words and buttons, so nothing changes while they read or press.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const [waiting, setWaiting] = useState(false)
  // The first photo loads alone, so it appears fast; the others follow.
  const [loadRest, setLoadRest] = useState(false)
  const touchX = useRef<number | null>(null)
  const slide = slides[index]
  const many = slides.length > 1
  const go = (step: number) => setIndex((current) => (current + step + slides.length) % slides.length)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoadRest(true), 1500)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!many || waiting || prefersReducedMotion()) return undefined
    const timer = window.setInterval(() => {
      const introPlaying = document.documentElement.classList.contains('intro-playing')
      if (!document.hidden && !introPlaying) setIndex((current) => (current + 1) % slides.length)
    }, STAY)
    return () => window.clearInterval(timer)
  }, [index, many, waiting, slides.length])

  return (
    <WoodFrame>
      <section
        aria-label={t.home.slideshow}
        className="relative isolate flex h-[calc(100svh-120px)] max-h-[620px] min-h-[480px] items-end overflow-hidden bg-mist-deep text-white lg:aspect-video lg:h-auto lg:max-h-[calc(100svh-140px)] lg:w-full"
        onTouchStart={(event) => {
          touchX.current = event.touches[0].clientX
        }}
        onTouchEnd={(event) => {
          const moved = event.changedTouches[0].clientX - (touchX.current ?? 0)
          touchX.current = null
          if (many && Math.abs(moved) > 50) go(moved < 0 ? 1 : -1)
        }}
      >
        {slides.map((item, i) => (
          <div key={item.id} aria-hidden="true" className={`absolute inset-0 -z-20 transition-opacity duration-[1400ms] ease-in-out ${i === index ? 'opacity-100' : 'opacity-0'}`}>
            {(i === index || loadRest) && (
              <Img photo={item.photo} alt="" eager={i === 0} className={`h-full w-full object-cover transition-transform duration-[8000ms] ease-out ${i === index ? 'scale-100' : 'scale-[1.08]'}`} />
            )}
          </div>
        ))}
        {/* Shade only where the words are, so the furniture stays bright. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/90 via-ink/45 via-45% to-transparent to-80% lg:bg-gradient-to-tr lg:from-ink/90 lg:via-ink/40 lg:via-35% lg:to-transparent lg:to-60%" />

        <div
          className="max-w-xl px-5 pb-8 sm:px-10 sm:pb-12 lg:px-14 lg:pb-14"
          onPointerEnter={(event) => event.pointerType === 'mouse' && setWaiting(true)}
          onPointerLeave={() => setWaiting(false)}
          onFocus={(event) => event.target.matches(':focus-visible') && setWaiting(true)}
          onBlur={() => setWaiting(false)}
        >
          <div key={slide.id} className="animate-fade-up">
            <h1 className="h-display wood-light text-[2.4rem] sm:text-6xl xl:text-7xl">{pick(slide.title)}</h1>
            <p className="lead on-photo mt-4 max-w-md text-white">{pick(slide.lead)}</p>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/showroom" className="btn btn-primary">
              {t.home.heroShowroom} <ArrowRight size={18} />
            </Link>
            <Link to="/contact" className="btn btn-glass">
              {t.nav.cta}
            </Link>
          </div>
        </div>
      </section>
    </WoodFrame>
  )
}
