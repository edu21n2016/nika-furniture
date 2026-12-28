import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FilmPlayer } from '../components/FilmPlayer'
import { FilmRails } from '../components/FilmRails'
import { FilmWall } from '../components/FilmWall'
import { TikTokIcon } from '../components/Icons'
import { AskSofa } from '../components/AskSofa'
import { UprightFilms } from '../components/UprightFilms'
import { filmRatio } from '../components/FilmCard'
import { TikTokShelf } from '../components/TikTokShelf'
import { EmptyState, ErrorState } from '../components/States'
import { getProducts, getVideos } from '../data/api'
import type { Video, VideoKind } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useShown } from '../hooks/useShown'
import { useSite } from '../hooks/useSite'
import { useLanguage } from '../i18n'

/** So many films under the large one hang in wide frames, in a row of two and a row of three. The tall ones after them hang upright. */
const WIDE_PLACES = 5
/** The page keeps its look whatever shape the films have: a tall phone film fills a wide frame here, and the player shows all of it. */
const inWideFrame = (film: Video): Video => (filmRatio(film) < 1.3 ? { ...film, width: 16, height: 9 } : film)

const kinds: VideoKind[] = ['workshop', 'showroom', 'delivery']

export function Videos() {
  const { t } = useLanguage()
  const site = useSite()
  const [params] = useSearchParams()
  const requested = params.get('kind')
  const kind = kinds.find((value) => value === requested)
  const videos = useApi(() => getVideos())
  const products = useApi(() => getProducts())
  const [playing, setPlaying] = useState<number | null>(null)

  const all = videos.data ?? []
  const films = kind ? all.filter((video) => video.kind === kind) : all
  const rest = films.slice(1)
  const tall = rest.slice(WIDE_PLACES).filter((film) => filmRatio(film) < 1)
  // A few tall ones would look lost on their own rail, so they join the wide ones.
  const upright = tall.length >= 4 ? tall : []
  const mixed = rest.filter((film) => !upright.includes(film))
  const play = (film: Video) => setPlaying(films.indexOf(film))
  const { limit, showMore, more } = useShown(mixed.length)
  const failed = Boolean(videos.error || products.error)
  const ready = Boolean(videos.data && products.data)
  const count = (value: VideoKind) => all.filter((video) => video.kind === value).length
  // Groups without films are left out, and one group alone needs no choice.
  const groups = kinds.filter((value) => count(value) > 0 || value === kind)
  const tags = [
    { to: '/videos', label: t.videos.all, active: !kind },
    ...groups.map((value) => ({ to: `/videos?kind=${value}`, label: t.videos.kinds[value], active: kind === value })),
  ]
  usePageMeta(kind ? `${t.videos.kinds[kind]} — ${t.meta.videos}` : t.meta.videos, t.videos.lead)

  return (
    <>
      <FilmWall film={ready && films[0] ? inWideFrame(films[0]) : undefined} product={products.data?.find((product) => product.slug === films[0]?.productSlug)} onPlay={() => setPlaying(0)} quiet={playing !== null} below={ready ? rest.length : 0}>
        <header className="mb-5 flex flex-col gap-x-10 gap-y-4 lg:mb-8 min-[1400px]:flex-row min-[1400px]:items-center min-[1400px]:justify-between">
          <h1 className="h-display wood-text text-3xl flat:!text-2xl sm:text-5xl">{t.videos.title}</h1>
          {/* One line that slides sideways on phones, so the film starts high on the screen. */}
          <nav aria-label={t.nav.videos} className="film-tags">
            {groups.length > 1 &&
              tags.map((tag) => (
                <Link key={tag.to} to={tag.to} aria-current={tag.active ? 'page' : undefined} className="film-tag">
                  {tag.label}
                </Link>
              ))}
            {site.socials.tiktok && (
              <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="film-tag film-tag-tiktok">
                <TikTokIcon />
                <span className="lg:hidden">TikTok</span>
                <span className="max-lg:hidden">{t.videos.onTikTok}</span>
              </a>
            )}
          </nav>
        </header>
        {!ready && !failed && <div className="skeleton mt-12 aspect-video max-h-[60svh] w-full" aria-hidden="true" />}
      </FilmWall>

      <div id="more-videos" className="scroll-mt-11">
        {(mixed.length > 0 || !upright.length) && (
          <div className={`container-site pt-12 ${upright.length ? 'pb-9 sm:pb-11' : 'pb-8 sm:pb-10'}`}>
            {failed ? (
              <ErrorState />
            ) : ready && films.length === 0 ? (
              <EmptyState text={t.videos.empty} />
            ) : (
              <>
                {mixed.length > 0 && <h2 className="sr-only">{t.videos.more}</h2>}
                <FilmRails films={mixed.map(inWideFrame)} products={products.data ?? []} limit={limit} quiet={playing !== null} onPlay={(index) => play(mixed[index])} />
                {more && (
                  <p className="mt-12 text-center">
                    <button type="button" onClick={showMore} className="btn btn-outline">
                      {t.videos.showMore}
                    </button>
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {upright.length > 0 && <UprightFilms films={upright} products={products.data ?? []} quiet={playing !== null} onPlay={play} />}
      </div>

      {ready && <TikTokShelf quiet={playing !== null} />}

      <section className="on-mist py-12 sm:py-16">
        <div className="container-site">
          <AskSofa title={t.videos.likeTitle} note={t.videos.likeLead} />
        </div>
      </section>

      {playing !== null && films[playing] && <FilmPlayer films={films} index={playing} products={products.data ?? []} onChange={setPlaying} onClose={() => setPlaying(null)} />}
    </>
  )
}
