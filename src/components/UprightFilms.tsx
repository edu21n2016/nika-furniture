import type { CSSProperties } from 'react'
import type { Product, Video } from '../data/types'
import { useMedia } from '../hooks/useMedia'
import { useShown } from '../hooks/useShown'
import { useLanguage } from '../i18n'
import { HangingFilm } from './FilmCard'

type Props = { films: Video[]; products: Product[]; quiet: boolean; onPlay: (film: Video) => void }

/** Shares films over as few rows as possible, all about equally full, so no film hangs alone at the end. */
function evenRows<T>(items: T[], most: number): T[][] {
  const count = Math.ceil(items.length / most)
  return Array.from({ length: count }, (_, row) => items.slice(Math.ceil((row * items.length) / count), Math.ceil(((row + 1) * items.length) / count)))
}

/**
 * Films made with a phone, held upright: they hang close together under the wide ones.
 * On phones they hang on one long rail that slides sideways; on larger screens four in a row, Either way more come only when the visitor asks for them.
 */
export function UprightFilms({ films, products, quiet, onPlay }: Props) {
  const { t, pick } = useLanguage()
  const tablet = useMedia('(min-width: 640px)')
  const { limit, showMore, more } = useShown(films.length, tablet ? 4 : 8, 'upright')
  const shown = films.slice(0, limit)
  const rows = tablet ? evenRows(shown, 4) : [shown]
  const most = Math.max(...rows.map((row) => row.length))

  return (
    <section className="container-site pb-8 first:pt-12 sm:pb-10">
      <h2 className="sr-only">{t.videos.upright}</h2>
      <div className="grid gap-12 sm:gap-14">
        {rows.map((row) => (
          <div key={row[0].id} className="upright-row">
            <div className="film-row upright-rail">
              <span aria-hidden="true" className="film-rail" />
              {row.map((film) => (
                <article key={film.id} className="upright-film" style={{ '--most': most } as CSSProperties}>
                  <HangingFilm
                    video={film}
                    product={products.find((product) => product.slug === film.productSlug)}
                    onPlay={() => onPlay(film)}
                    quiet={quiet}
                    sizes="(min-width: 640px) 23vw, 44vw"
                    className="w-full"
                    style={{ aspectRatio: 9 / 16 }}
                  />
                  <h3 className="mt-4 line-clamp-2 font-semibold leading-snug text-ink lg:text-lg">{pick(film.title)}</h3>
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
      {more && (
        <p className="mt-12 text-center">
          <button type="button" onClick={showMore} className="btn btn-outline">
            {t.videos.showMore}
          </button>
        </p>
      )}
    </section>
  )
}
