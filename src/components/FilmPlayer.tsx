import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Product, Video } from '../data/types'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'
import { ContactActions } from './ContactActions'
import { Dialog } from './Dialog'
import { filmRatio } from './FilmCard'
import { Img } from './Img'
import { Price } from './Price'

type Props = { films: Video[]; index: number; products: Product[]; onChange: (index: number) => void; onClose: () => void }

/**
 * Plays one film with its piece and the contact buttons. They stand beside the film on wide screens and
 * sideways phones, and below it on upright ones; the sizes in .player keep everything on the screen.
 */
export function FilmPlayer({ films, index, products, onChange, onClose }: Props) {
  const { t, pick } = useLanguage()
  const site = useSite()
  const film = films[index]
  const title = pick(film.title)
  const product = products.find((entry) => entry.slug === film.productSlug)
  // The real shape is read from the file, in case the saved size is missing.
  const [shape, setShape] = useState({ id: '', ratio: 1 })
  const ratio = shape.id === film.id ? shape.ratio : filmRatio(film)
  // Films that are not uploaded yet cannot play, so they are skipped.
  const step = (delta: number) => {
    let next = index
    do next = (next + delta + films.length) % films.length
    while (!films[next].src && next !== index)
    onChange(next)
  }
  const several = films.filter((entry) => entry.src).length > 1

  return (
    <Dialog label={title} onClose={onClose} onArrow={several ? step : undefined} className="!w-fit" closeClassName="lg:!top-0 flat:!top-0">
      <div className="player dark" style={{ '--ratio': ratio } as CSSProperties}>
        <video
          key={film.id}
          src={film.src}
          poster={film.poster?.src}
          aria-label={title}
          controls
          autoPlay
          playsInline
          preload="metadata"
          onLoadedMetadata={({ currentTarget }) => currentTarget.videoWidth && setShape({ id: film.id, ratio: currentTarget.videoWidth / currentTarget.videoHeight })}
          className="player-film"
        />
        <div className="player-words">
          <div className="flex min-h-11 flex-wrap items-center gap-2">
            {several && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={t.common.previous} className="btn-icon bg-white text-night hover:bg-brand hover:text-white">
                  <ArrowLeft size={18} />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={t.common.next} className="btn-icon bg-white text-night hover:bg-brand hover:text-white">
                  <ArrowRight size={18} />
                </button>
              </>
            )}
            <p className="h-title line-clamp-2 min-w-0 flex-1 pl-1 text-base text-white flat:!basis-full flat:!pl-0 lg:mt-4 lg:basis-full lg:pl-0 lg:text-2xl">{title}</p>
          </div>
          <p className="hidden leading-relaxed text-white/80 lg:block">{pick(film.caption)}</p>
          {product && (
            <Link replace to={`/showroom/${product.slug}`} className="group flex flex-wrap items-center gap-3 bg-white/10 p-2 text-white transition-colors hover:bg-white/15">
              <span className="media-frame h-14 w-14 shrink-0 lg:h-20 lg:w-24">
                <Img photo={product.photos[0]} alt="" sizes="120px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">{pick(product.name)}</span>
                <Price product={product} className="text-sm sm:text-base" />
              </span>
              <span className="btn btn-primary btn-sm shrink-0 flat:!w-full max-sm:px-3 lg:w-full">{t.videos.seePiece}</span>
            </Link>
          )}
          <ContactActions
            variant="bar"
            channels={['call', 'telegram', 'whatsapp']}
            message={product ? t.contact.productMessage(pick(product.name), `${site.url}/showroom/${product.slug}`) : undefined}
          />
        </div>
      </div>
    </Dialog>
  )
}
