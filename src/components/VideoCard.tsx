import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Play } from 'lucide-react'
import type { Video } from '../data/types'
import { useLanguage } from '../i18n'
import { Dialog } from './Dialog'
import { Img } from './Img'

type Props = {
  video: Video
  sizes?: string
  /** The main film beside the page title. */
  large?: boolean
}

/** A film on a dark glass screen; it opens in a player. Shows "coming soon" until the admin uploads the file. */
export function VideoCard({ video, sizes = '(min-width: 1024px) 50vw, 100vw', large = false }: Props) {
  const { t, pick } = useLanguage()
  const [open, setOpen] = useState(false)
  // Width ÷ height of the film. Phone films are tall, so it is read from the file.
  const [ratio, setRatio] = useState(16 / 9)
  const title = pick(video.title)
  const ready = Boolean(video.src)

  const card = (
    <>
      <span className="film-screen">
        <span className="media-frame media-zoom block aspect-video rounded-[10px]">
          <Img photo={video.poster} alt="" sizes={sizes} eager={large} />
          <span className="absolute inset-0 bg-gradient-to-t from-night/45 via-transparent to-transparent" />
          <span className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${ready ? `film-play ${large ? 'h-20 w-20 sm:h-24 sm:w-24' : 'h-16 w-16 sm:h-20 sm:w-20'}` : 'whitespace-nowrap rounded-full bg-night/70 px-5 py-2.5 text-sm font-semibold text-white'}`}>
            {ready ? <Play size={large ? 34 : 28} fill="currentColor" className="ml-1" /> : t.common.comingSoon}
          </span>
          <span className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 text-sm font-semibold text-white">
            <span className="film-chip">{t.videos.kinds[video.kind]}</span>
            {video.duration && <span className="film-chip tabular-nums">{video.duration}</span>}
          </span>
        </span>
      </span>
      <span className="mt-4 block px-1 text-left">
        <span role="heading" aria-level={2} className={`h-title block text-ink transition-colors group-hover:text-accent ${large ? 'text-xl sm:text-2xl' : 'text-xl'}`}>
          {title}
        </span>
        <span className="mt-1 block text-base leading-relaxed text-ink-muted">{pick(video.caption)}</span>
      </span>
    </>
  )

  return (
    <>
      {ready ? (
        <button type="button" onClick={() => setOpen(true)} className="group block w-full" aria-label={`${t.common.watch}: ${title}`}>
          {card}
        </button>
      ) : video.productSlug ? (
        <Link to={`/showroom/${video.productSlug}`} className="group block" aria-label={`${title} — ${t.videos.seePiece}`}>
          {card}
        </Link>
      ) : (
        <div className="group">{card}</div>
      )}
      {open && video.src && (
        <Dialog label={title} onClose={() => setOpen(false)} className="!w-fit">
          {/* As big as the window allows, with the close button above and the title below always in view. */}
          <div className="player" style={{ '--ratio': ratio } as CSSProperties}>
            <div className="film-screen">
              <video
                src={video.src}
                poster={video.poster.src}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onLoadedMetadata={({ currentTarget: film }) => film.videoWidth && setRatio(film.videoWidth / film.videoHeight)}
                className="w-full rounded-[10px] bg-black object-contain"
                style={{ aspectRatio: ratio }}
              />
            </div>
            <div className="mt-3 flex min-h-11 items-center justify-between gap-3 text-white">
              <p className="h-title line-clamp-2 text-base sm:text-xl">{title}</p>
              {video.productSlug && (
                <Link to={`/showroom/${video.productSlug}`} className="btn btn-light btn-sm shrink-0">
                  {t.videos.seePiece} <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
