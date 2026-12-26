import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ContactActions } from '../components/ContactActions'
import { FilmPlayer } from '../components/FilmPlayer'
import { FilmRails } from '../components/FilmRails'
import { TikTokIcon } from '../components/Icons'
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
  const count = (value: VideoKind) => all.filter((video) => video.kind === value).length
  // Groups without films are left out, and one group alone needs no choice.
  const groups = kinds.filter((value) => count(value) > 0 || value === kind)
  const tags = [
    { to: '/videos', label: t.videos.all, count: all.length, active: !kind },
    ...groups.map((value) => ({ to: `/videos?kind=${value}`, label: t.videos.kinds[value], count: count(value), active: kind === value })),
  ]
  usePageMeta(kind ? `${t.videos.kinds[kind]} — ${t.meta.videos}` : t.meta.videos, t.videos.lead)

  return (
    <>
      <div className="container-site pb-14 pt-[92px] sm:pb-20 lg:pt-[104px]">
        <header className="mb-6 flex flex-col gap-x-10 gap-y-4 flat:!gap-y-3 sm:mb-7 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="h-display wood-text text-3xl flat:!text-2xl sm:text-5xl">{t.videos.title}</h1>
            <p className="lead mt-2 hidden max-w-xl flat:!hidden sm:block">{t.videos.lead}</p>
          </div>
          {groups.length > 1 && (
            <nav aria-label={t.nav.videos} className="grid shrink-0 grid-cols-2 gap-2 flat:!gap-1.5 sm:flex sm:flex-wrap">
              {tags.map((tag) => (
                <Link key={tag.to} to={tag.to} aria-current={tag.active ? 'page' : undefined} className="film-tag">
                  <span className="min-w-0 flex-1 leading-tight">{tag.label}</span>
                  <span className="tabular-nums opacity-80">{tag.count}</span>
                </Link>
              ))}
            </nav>
          )}
        </header>

        {videos.error || products.error ? (
          <ErrorState />
        ) : !videos.data || !products.data ? (
          <div className="skeleton aspect-video max-h-[60svh] w-full" aria-hidden="true" />
        ) : films.length === 0 ? (
          <EmptyState text={t.videos.empty} />
        ) : (
          <>
            <FilmRails films={films} products={products.data} limit={limit} onPlay={setPlaying} />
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

      <section className="on-mist py-12 text-center sm:py-16">
        <div className="container-site">
          <h2 className="h-display wood-text text-3xl sm:text-4xl">{t.videos.likeTitle}</h2>
          <p className="lead mx-auto mb-7 mt-3 max-w-xl text-balance">{t.videos.likeLead}</p>
          <div className="mx-auto w-fit max-sm:w-full">
            <ContactActions channels={['call', 'telegram', 'whatsapp']} />
          </div>
          <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-ink-soft underline-offset-4 hover:text-accent hover:underline">
            <TikTokIcon /> {t.videos.follow}
          </a>
        </div>
      </section>

      {playing !== null && films[playing] && <FilmPlayer films={films} index={playing} products={products.data ?? []} onChange={setPlaying} onClose={() => setPlaying(null)} />}
    </>
  )
}
