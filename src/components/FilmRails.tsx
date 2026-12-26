import { Link } from 'react-router-dom'
import type { Product, Video } from '../data/types'
import { useMedia } from '../hooks/useMedia'
import { useLanguage } from '../i18n'
import { FILM_PLANS, photoRows } from '../lib/photoRows'
import { ContactActions } from './ContactActions'
import { FilmPiece, filmRatio, HangingFilm } from './FilmCard'
import { Img } from './Img'
import { Price } from './Price'

type Props = { films: Video[]; products: Product[]; limit: number; onPlay: (index: number) => void }

/** One film with its words and its piece beside it, for wide screens. `flip` puts the film at the right. */
function LeadFilm({ film, product, onPlay, flip, eager }: { film: Video; product?: Product; onPlay: () => void; flip: boolean; eager: boolean }) {
  const { t, pick } = useLanguage()
  const ratio = filmRatio(film)
  // Only a photo that differs from the film's cover, so the same picture never stands beside itself.
  const cover = film.poster?.src ?? product?.photos[0]?.src
  const photo = product?.photos.find((entry) => entry.src !== cover)
  return (
    <div className={`flex items-center gap-10 xl:gap-14 ${flip ? 'flex-row-reverse' : ''}`}>
      <HangingFilm
        video={film}
        product={product}
        onPlay={onPlay}
        eager={eager}
        sizes="60vw"
        className="shrink-0"
        // As tall as the window allows, so the whole film is seen at once.
        style={{ width: `min(${ratio > 1 ? (photo ? 54 : 62) : 32}%, calc(clamp(18rem, 100vh - 300px, 34rem) * ${ratio}))` }}
      />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-10 gap-y-6">
        <div className="min-w-[15rem] flex-1">
          <p className="text-sm font-semibold text-accent">{t.videos.kinds[film.kind]}</p>
          <h2 className="h-display mt-2 text-3xl xl:text-4xl">{pick(film.title)}</h2>
          <p className="lead mt-3">{pick(film.caption)}</p>
          {!product && (
            <div className="mt-6">
              <ContactActions channels={['call', 'telegram', 'whatsapp']} />
            </div>
          )}
          {product && !photo && (
            <Link to={`/showroom/${product.slug}`} className="group mt-6 block border-t border-line pt-5">
              <span className="flex flex-wrap items-baseline gap-x-4">
                <span className="h-title text-lg transition-colors group-hover:text-accent">{pick(product.name)}</span>
                <Price product={product} />
              </span>
              <span className="btn btn-primary btn-sm mt-4 group-hover:bg-brand-dark">{t.videos.seePiece}</span>
            </Link>
          )}
        </div>
        {product && photo && (
          <Link to={`/showroom/${product.slug}`} className="group block min-w-[15rem] max-w-sm flex-1">
            <span className="media-frame media-zoom block aspect-[3/2] max-h-[30vh] w-full">
              <Img photo={photo} alt="" sizes="25vw" />
            </span>
            <span className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="h-title text-lg transition-colors group-hover:text-accent">{pick(product.name)}</span>
              <Price product={product} />
            </span>
            <span className="btn btn-primary btn-sm mt-3 group-hover:bg-brand-dark">{t.videos.seePiece}</span>
          </Link>
        )}
      </div>
    </div>
  )
}

/** Films of any shape hanging from wooden rails. Every row has its own rail, and its films share one height. */
export function FilmRails({ films, products, limit, onPlay }: Props) {
  const { pick } = useLanguage()
  const wide = useMedia('(min-width: 1024px)')
  const tablet = useMedia('(min-width: 640px)')
  // A sideways phone is low, so its films hang two or more in a row.
  const low = useMedia('(orientation: landscape) and (max-height: 520px) and (max-width: 1023px)')
  const pieceOf = (film: Video) => products.find((product) => product.slug === film.productSlug)
  // On wide screens the first film hangs alone, with its words and its piece beside it.
  const lead = wide && !low ? films.slice(0, 1) : []
  const rows = [...lead.map((film) => [film]), ...photoRows(films.slice(lead.length), filmRatio, FILM_PLANS[low ? 'low' : wide ? 'wide' : tablet ? 'tablet' : 'phone'])]
  let before = 0

  return (
    <div className="grid gap-9 sm:gap-11">
      {rows.map((row, rowIndex) => {
        const first = before
        before += row.length
        if (first >= limit) return null
        const sum = row.reduce((total, film) => total + filmRatio(film), 0)
        const alone = row.length === 1
        return (
          <div key={row[0].id} className="film-row">
            <span aria-hidden="true" className="film-rail" />
            {alone && wide && !low ? (
              <LeadFilm film={row[0]} product={pieceOf(row[0])} onPlay={() => onPlay(first)} flip={rowIndex % 2 === 1} eager={rowIndex === 0} />
            ) : (
              <div className="flex justify-center gap-4 sm:gap-6 lg:gap-8">
                {row.map((film, index) => {
                  const ratio = filmRatio(film)
                  const product = pieceOf(film)
                  // One upright film on a small screen has its words beside it, so no side is empty.
                  const beside = alone && ratio < 1
                  return (
                    <article key={film.id} className={`min-w-0 ${beside ? 'grid w-full grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-5' : ''}`} style={beside ? undefined : { flex: `${ratio} 1 0%`, maxWidth: alone ? undefined : `calc(72vh * ${ratio})` }}>
                      <HangingFilm video={film} product={product} onPlay={() => onPlay(first + index)} eager={rowIndex === 0} sizes={`${Math.ceil((ratio / sum) * 100)}vw`} className="w-full" />
                      <div>
                        <h2 className={`h-title mt-3 line-clamp-2 ${row.length > 1 && !tablet ? 'text-base' : 'text-lg'} lg:text-xl`}>{pick(film.title)}</h2>
                        {(alone || tablet) && <p className={`mt-1 leading-relaxed text-ink-muted ${beside ? 'line-clamp-4' : 'line-clamp-2'}`}>{pick(film.caption)}</p>}
                        {product && <FilmPiece product={product} />}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
