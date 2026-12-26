import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import type { HeroSlide } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { prefersReducedMotion } from './wood/shared'

/** Full photos that fade into each other, with the headline and buttons on a soft shade. */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const { t, pick } = useLanguage()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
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

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.home.slideshow}
      className="arch relative isolate flex h-[calc(100svh-104px)] max-h-[640px] min-h-[520px] items-end overflow-hidden bg-mist-deep text-white lg:aspect-video lg:h-auto lg:max-h-[calc(100svh-112px)] lg:w-full"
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

      <div className="w-full px-5 pb-4 sm:px-10 sm:pb-8 lg:px-14">
        <div key={slide.id} className="max-w-xl animate-fade-up">
          <h1 className="h-display wood-light text-[2.4rem] sm:text-6xl xl:text-7xl">{pick(slide.title)}</h1>
          <p className="lead on-photo mt-4 max-w-md text-white">{pick(slide.lead)}</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/showroom" className="btn btn-primary">
            {t.home.heroShowroom} <ArrowRight size={18} />
          </Link>
          <Link to="/contact" className="btn btn-glass">
            {t.nav.cta}
          </Link>
        </div>

        {many && (
          // Room on the right for the floating chat button on phones and tablets.
          <div className="mt-4 flex items-center gap-3 pr-14 sm:mt-8 lg:pr-0">
            <div className="flex flex-1 gap-2 sm:max-w-md">
              {slides.map((item, i) => (
                <button key={item.id} type="button" onClick={() => setIndex(i)} aria-label={t.home.slide(i + 1, slides.length)} aria-current={i === index} className="flex h-11 flex-1 items-center">
                  <span className="block h-1 w-full overflow-hidden rounded-full bg-white/35">
                    {i === index && (
                      <span
                        // Restarts with each slide; when the bar is full, the next photo comes.
                        key={`${item.id}-${playing}`}
                        onAnimationEnd={() => go(1)}
                        className={`block h-full origin-left bg-white ${playing ? 'hero-progress' : ''}`}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? t.home.pause : t.home.play} className="btn-icon btn-glass">
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <div className="ml-auto hidden gap-2 sm:flex">
              <button type="button" onClick={() => go(-1)} aria-label={t.common.previous} className="btn-icon btn-glass">
                <ArrowLeft size={18} />
              </button>
              <button type="button" onClick={() => go(1)} aria-label={t.common.next} className="btn-icon btn-glass">
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
