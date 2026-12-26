import { useEffect, useRef, useState } from 'react'
import { site } from '../config/site'
import type { Video } from '../data/types'
import { useLanguage } from '../i18n'
import { FilmPreview, usePreview } from './FilmPreview'
import { TikTokIcon } from './Icons'
import { Img } from './Img'

/** How long the phone shows one film, and how many times it goes through all of them before it rests. */
const TURN = 7000
const ROUNDS = 2
const NOTE = 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-2.59-2.6c.27 0 .53.04.77.12V9.77a5.7 5.7 0 1 0 4.91 5.63V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z'

/** The TikTok sign, cut from one thick piece of walnut. */
function CarvedNote() {
  return (
    <svg viewBox="4 2.8 17.2 18.8" className="tiktok-note">
      <defs>
        <clipPath id="note-shape">
          <path d={NOTE} />
        </clipPath>
        <linearGradient id="note-light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd9a3" stopOpacity=".6" />
          <stop offset=".55" stopColor="#b97a45" stopOpacity=".34" />
          <stop offset="1" stopColor="#5a2f14" stopOpacity=".4" />
        </linearGradient>
      </defs>
      {/* The thickness of the board, from the back to the front. */}
      {Array.from({ length: 12 }, (_, index) => (
        <path key={index} d={NOTE} fill={index < 2 ? '#2a1207' : '#4b2611'} transform={`translate(${(12 - index) * 0.085} ${(12 - index) * 0.03})`} />
      ))}
      <g clipPath="url(#note-shape)">
        <image href="/media/wood/grain.webp" x="-2" y="0" width="30" height="24" preserveAspectRatio="xMidYMid slice" />
        <rect x="0" y="0" width="24" height="24" fill="url(#note-light)" />
        <path d={NOTE} fill="none" stroke="#ffe6c2" strokeOpacity=".6" strokeWidth=".16" />
      </g>
    </svg>
  )
}

/** The way to the shop's TikTok: its sign carved from walnut on a shelf, beside one phone that plays the shop's films in turn. */
export function TikTokShelf({ films, quiet }: { films: Video[]; quiet: boolean }) {
  const { t } = useLanguage()
  const ref = useRef<HTMLAnchorElement>(null)
  const live = usePreview(ref, true, !quiet)
  const [turn, setTurn] = useState(0)
  // The newest films already stand at the top of the page, so the phone begins with the last ones.
  const shown = films.filter((film) => film.poster).reverse()
  const film = shown[turn % (shown.length || 1)]
  const resting = turn >= shown.length * ROUNDS

  useEffect(() => {
    if (!live || resting) return undefined
    const timer = window.setTimeout(() => setTurn(turn + 1), TURN)
    return () => window.clearTimeout(timer)
  }, [live, resting, turn])

  return (
    <section className="container-site grid items-center gap-x-16 gap-y-10 pb-16 pt-4 flat:!grid-cols-2 flat:!gap-x-8 sm:pb-24 lg:grid-cols-2">
      <div className="max-lg:text-center flat:!text-left">
        <h2 className="h-display wood-text text-balance text-4xl flat:!text-3xl sm:text-5xl xl:text-6xl">{t.videos.tiktokMore}</h2>
        <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="btn btn-primary mt-7 max-sm:w-full lg:mt-9">
          <TikTokIcon /> {t.videos.follow}
        </a>
      </div>
      {/* The button says the same, so this link is skipped by keyboards and screen readers. */}
      <a ref={ref} href={site.socials.tiktok} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true" className="tiktok-shelf">
        <CarvedNote />
        {film?.poster && (
          <span className="tiktok-phone">
            <Img key={film.id} photo={film.poster} alt="" sizes="260px" className="absolute inset-0 h-full w-full object-cover" />
            {live && !resting && film.src && <FilmPreview key={`play-${film.id}`} src={film.src} />}
          </span>
        )}
      </a>
    </section>
  )
}
