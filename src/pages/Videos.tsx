import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FilmPlayer } from '../components/FilmPlayer'
import { FilmRails } from '../components/FilmRails'
import { FilmWall } from '../components/FilmWall'
import { TikTokIcon } from '../components/Icons'
import { AskSofa } from '../components/AskSofa'
import { TikTokShelf } from '../components/TikTokShelf'
import { EmptyState, ErrorState } from '../components/States'
import { site } from '../config/site'
import { getProducts, getVideos } from '../data/api'
import type { VideoKind } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useShown } from '../hooks/useShown'
import { useLanguage } from '../i18n'

const kinds: VideoKind[] = ['workshop', 'showroom', 'delivery']

export function Videos() {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const requested = params.get('kind')
  const kind = kinds.find((value) => value === requested)
  const videos = useApi(() => getVideos())
  const products = useApi(() => getProducts())
  const [playing, setPlaying] = useState<number | null>(null)

  const all = videos.data ?? []
  const films = kind ? all.filter((video) => video.kind === kind) : all
  const { limit, showMore, more } = useShown(films.length)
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
      <FilmWall film={ready ? films[0] : undefined} product={products.data?.find((product) => product.slug === films[0]?.productSlug)} onPlay={() => setPlaying(0)} quiet={playing !== null} below={ready ? films.length - 1 : 0}>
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
            <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="film-tag film-tag-tiktok">
              <TikTokIcon />
              <span className="lg:hidden">TikTok</span>
              <span className="max-lg:hidden">{t.videos.onTikTok}</span>
            </a>
          </nav>
        </header>
        {!ready && !failed && <div className="skeleton mt-12 aspect-video max-h-[60svh] w-full" aria-hidden="true" />}
      </FilmWall>

      <div id="more-videos" className="container-site scroll-mt-11 pb-14 pt-12 sm:pb-20">
        {failed ? (
          <ErrorState />
        ) : ready && films.length === 0 ? (
          <EmptyState text={t.videos.empty} />
        ) : (
          <>
            {/* The first film hangs on the wall above. */}
            {films.length > 1 && <h2 className="sr-only">{t.videos.more}</h2>}
            <FilmRails films={films.slice(1)} products={products.data ?? []} limit={limit - 1} quiet={playing !== null} onPlay={(index) => setPlaying(index + 1)} />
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

      {ready && <TikTokShelf films={all} quiet={playing !== null} />}

      <section className="on-mist py-12 sm:py-16">
        <div className="container-site">
          <AskSofa title={t.videos.likeTitle} note={t.videos.likeLead} />
        </div>
      </section>

      {playing !== null && films[playing] && <FilmPlayer films={films} index={playing} products={products.data ?? []} onChange={setPlaying} onClose={() => setPlaying(null)} />}
    </>
  )
}
