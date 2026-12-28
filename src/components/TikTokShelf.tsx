import { useRef } from 'react'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { FilmPreview, usePreview } from './FilmPreview'
import { TikTokIcon } from './Icons'
import { Img } from './Img'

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

/** The small film on the phone: two cushions are placed on a miniature sofa under the shop's sign. */
const CLIP = { src: '/media/video/mini-sofa.mp4', poster: { src: '/media/mini-sofa.webp', width: 540, height: 960 } }

/** The way to the shop's TikTok: its sign carved from walnut on a shelf, beside a phone that plays a small film. */
export function TikTokShelf({ quiet }: { quiet: boolean }) {
  const { t } = useLanguage()
  const site = useSite()
  const ref = useRef<HTMLAnchorElement>(null)
  const live = usePreview(ref, true, !quiet, true)

  if (!site.socials.tiktok) return null
  return (
    <section className="container-site pb-12 pt-6 sm:pb-16 sm:pt-8">
      <div className="tiktok-stage">
        <div className="max-lg:text-center flat:!text-left lg:self-center">
          <h2 className="h-display wood-text text-balance text-4xl flat:!text-3xl sm:text-5xl lg:max-w-[9em] lg:text-[clamp(2.4rem,4vw,4.25rem)]">{t.videos.tiktokMore}</h2>
          <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="btn btn-primary mt-7 max-sm:w-full lg:mt-9">
            <TikTokIcon /> {t.videos.follow}
          </a>
        </div>
        {/* The button says the same, so this link is skipped by keyboards and screen readers. */}
        <a ref={ref} href={site.socials.tiktok} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true" className="tiktok-shelf">
          <CarvedNote />
          <span className="tiktok-phone">
            <Img photo={CLIP.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
            {live && <FilmPreview src={CLIP.src} />}
            <span className="tiktok-badge">
              <TikTokIcon size={16} />
            </span>
          </span>
        </a>
      </div>
    </section>
  )
}
