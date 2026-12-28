import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import type { Product, Video } from '../data/types'
import { useLanguage } from '../i18n'
import { TikTokIcon } from './Icons'
import { FilmPreview, usePreview } from './FilmPreview'
import { Img } from './Img'
import { Price } from './Price'

/** Width divided by height of a film. Without a saved size it counts as a normal wide film. */
export const filmRatio = ({ width, height }: Video) => (width && height ? Math.min(2.2, Math.max(0.5, width / height)) : 16 / 9)

/** The film's cover. Without one (or when it does not load): the photo of its piece, then a wooden panel with the title. */
function Cover({ video, product, sizes, eager }: { video: Video; product?: Product; sizes: string; eager: boolean }) {
  const { pick } = useLanguage()
  const [failed, setFailed] = useState(0)
  const photo = [video.poster, product?.photos[0]].filter((entry) => entry?.src)[failed]
  if (photo) return <Img key={photo.src} photo={photo} alt="" sizes={sizes} eager={eager} onError={() => setFailed((value) => value + 1)} className="absolute inset-0 h-full w-full object-cover" />
  return (
    <span className="film-panel">
      <span className="carved line-clamp-4 text-lg font-extrabold leading-snug sm:text-2xl">{pick(video.title)}</span>
    </span>
  )
}

type Props = { video: Video; product?: Product; onPlay: () => void; /** Moves by itself as soon as it is seen. */ auto?: boolean; /** No silent preview now, because the player is open. */ quiet?: boolean; sizes?: string; eager?: boolean; className?: string; style?: CSSProperties }

/** A film hanging from the rail by two leather loops. Pressing it opens the player, or TikTok when the film is only there. */
export function HangingFilm({ video, product, onPlay, auto = false, quiet = false, sizes = '100vw', eager = false, className = '', style }: Props) {
  const { t, pick } = useLanguage()
  const ref = useRef<HTMLButtonElement>(null)
  const moving = usePreview(ref, auto, !quiet)
  const title = pick(video.title)
  const inside = (
    <>
      <span aria-hidden="true" className="film-loop left-[14%]" />
      <span aria-hidden="true" className="film-loop right-[14%]" />
      <span className="film-face">
        <Cover video={video} product={product} sizes={sizes} eager={eager} />
        {moving && video.src && <FilmPreview src={video.src} />}
        <span className="absolute inset-0 bg-gradient-to-t from-night/50 via-transparent via-40% to-transparent" />
        {video.src ? (
          <span className="film-button">
            <Play size={22} fill="currentColor" className="ml-0.5" aria-hidden="true" />
          </span>
        ) : video.tiktokUrl ? (
          <span className="film-button">
            <TikTokIcon size={22} />
          </span>
        ) : (
          <span className="absolute bottom-3 left-3 rounded-ui bg-night/75 px-3 py-1.5 text-sm font-semibold text-white">{t.common.comingSoon}</span>
        )}
        {video.duration && video.src && <span className="film-time absolute bottom-3 right-3 rounded-ui bg-night/70 px-2 py-1 text-sm font-semibold tabular-nums text-white">{video.duration}</span>}
      </span>
    </>
  )
  const shared = { className: `film-hang ${className}`, style: { aspectRatio: filmRatio(video), ...style } }
  if (!video.src && video.tiktokUrl) {
    return (
      <a href={video.tiktokUrl} target="_blank" rel="noreferrer" aria-label={`${t.common.watch}: ${title} (TikTok)`} {...shared}>
        {inside}
      </a>
    )
  }
  if (!video.src) return <div {...shared}>{inside}</div>
  return (
    <button ref={ref} type="button" onClick={onPlay} aria-label={`${t.common.watch}: ${title}`} {...shared}>
      {inside}
    </button>
  )
}

/** The piece in a film: name and price, leading to its page. */
export function FilmPiece({ product }: { product: Product }) {
  const { pick } = useLanguage()
  return (
    <Link to={`/showroom/${product.slug}`} className="group/piece -mx-1 mt-1 flex min-h-11 flex-wrap items-center gap-x-3 px-1 text-[15px]">
      <span className="font-semibold text-ink underline decoration-ink/25 underline-offset-4 transition-colors group-hover/piece:text-accent group-hover/piece:decoration-current">{pick(product.name)}</span>
      <Price product={product} />
    </Link>
  )
}
