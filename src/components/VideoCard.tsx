import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Play } from 'lucide-react'
import type { Video } from '../data/types'
import { useLanguage } from '../i18n'
import { Dialog } from './Dialog'
import { Img } from './Img'

type Props = { video: Video; sizes?: string }

/** Poster card that opens the video in a player. Shows "coming soon" until the admin uploads the file. */
export function VideoCard({ video, sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw' }: Props) {
  const { t, pick } = useLanguage()
  const [open, setOpen] = useState(false)
  const title = pick(video.title)
  const ready = Boolean(video.src)

  const poster = (
    <div className="media-frame media-zoom aspect-[4/5]">
      <Img photo={video.poster} alt="" sizes={sizes} />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-ink/20" />
      <span className="tag absolute left-4 top-4">{t.videos.kinds[video.kind]}</span>
      {ready ? (
        <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-lift transition duration-300 ease-soft group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
          <Play size={22} fill="currentColor" className="ml-1" />
        </span>
      ) : (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/40 px-4 py-2 text-xs text-white backdrop-blur">
          {t.common.comingSoon}
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-5 text-left text-white">
        <h3 className="font-display text-2xl font-medium leading-tight">{title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-white/75">{pick(video.caption)}</p>
        {video.duration && <p className="mt-3 text-xs tabular-nums text-white/60">{video.duration}</p>}
      </div>
    </div>
  )

  return (
    <>
      {ready ? (
        <button type="button" onClick={() => setOpen(true)} className="group block w-full" aria-label={`${t.common.watch}: ${title}`}>
          {poster}
        </button>
      ) : video.productSlug ? (
        <Link to={`/showroom/${video.productSlug}`} className="group block" aria-label={`${title} — ${t.videos.seePiece}`}>
          {poster}
        </Link>
      ) : (
        <div className="group">{poster}</div>
      )}
      {open && video.src && (
        <Dialog label={title} onClose={() => setOpen(false)}>
          <div className="overflow-hidden rounded-xl bg-black">
            <video src={video.src} poster={video.poster.src} controls autoPlay playsInline preload="metadata" className="max-h-[78svh] w-full object-contain" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-white">
            <p className="font-display text-2xl">{title}</p>
            {video.productSlug && (
              <Link to={`/showroom/${video.productSlug}`} className="btn btn-light btn-sm">
                {t.videos.seePiece} <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </Dialog>
      )}
    </>
  )
}
