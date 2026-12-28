import type { CSSProperties, ReactNode } from 'react'
import { ArrowDown } from 'lucide-react'
import type { Product, Video } from '../data/types'
import { useLanguage } from '../i18n'
import { filmRatio, HangingFilm } from './FilmCard'

type Props = { film?: Video; product?: Product; onPlay: () => void; /** The next films, hanging at the right when the first one is a tall phone film, so that side is not empty. */ beside: Video[]; products: Product[]; onPlayBeside: (film: Video) => void; quiet: boolean; /** How many films hang below the wall. */ below: number; children: ReactNode }

/** The dark workshop wall at the top of Videos: the page title, and the newest film moving silently in warm light. */
export function FilmWall({ film, product, onPlay, beside, products, onPlayBeside, quiet, below, children }: Props) {
  const { t, pick } = useLanguage()
  const ratio = film ? filmRatio(film) : 1
  const upright = ratio < 1
  return (
    <section className="film-wall dark" style={beside.length ? ({ '--wall-most': filmRatio(beside[0]) < 1 ? '25vw' : '22vw' } as CSSProperties) : undefined}>
      <div className="container-site pb-16 pt-[92px] lg:pt-[112px]">
        {children}
        {film && (
          <div className="film-row">
            <span aria-hidden="true" className="film-rail" />
            <div className={`flex gap-6 flat:!flex-row flat:!items-center lg:flex-row lg:items-center lg:gap-12 xl:gap-16 ${upright ? 'items-center' : 'flex-col'}`}>
              <HangingFilm key={film.id} video={film} product={product} onPlay={onPlay} quiet={quiet} auto eager sizes="(min-width: 1024px) 60vw, 100vw" className={`wall-film shrink-0 self-start ${upright ? 'wall-film-upright' : ''}`} />
              {/* Only the name and one line: the picture is the button, and the player shows the piece and its price. */}
              <div className="min-w-0 flat:!flex-1 lg:flex-1">
                <h2 className={`h-display text-balance text-white flat:!text-2xl sm:text-4xl lg:text-5xl min-[1700px]:text-6xl ${upright ? 'text-2xl' : 'text-3xl'}`}>{pick(film.title)}</h2>
                <p className="mt-3 max-w-md leading-relaxed text-white/80 flat:!text-base sm:text-lg lg:mt-5 lg:text-xl">{pick(film.caption)}</p>
              </div>
              {beside.length > 0 && (
                <div className="flex shrink-0 gap-6 self-start xl:gap-9">
                  {beside.map((next) => (
                    <HangingFilm
                      key={next.id}
                      video={next}
                      product={products.find((entry) => entry.slug === next.productSlug)}
                      onPlay={() => onPlayBeside(next)}
                      quiet={quiet}
                      sizes={filmRatio(next) < 1 ? '20vw' : '45vw'}
                      className="wall-film-beside shrink-0"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {/* On the lower edge of the wall: says that there is more, and goes there. */}
      {below > 0 && (
        <a
          href="#more-videos"
          onClick={(event) => {
            event.preventDefault()
            document.getElementById('more-videos')?.scrollIntoView()
          }}
          className="wall-down"
        >
          {t.videos.below(below)}
          <ArrowDown size={18} aria-hidden="true" />
        </a>
      )}
    </section>
  )
}
