import { Link, useSearchParams } from 'react-router-dom'
import { TikTokIcon } from '../components/Icons'
import { PageHeader } from '../components/SectionHeading'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States'
import { VideoCard } from '../components/VideoCard'
import { site } from '../config/site'
import { getVideos } from '../data/api'
import type { VideoKind } from '../data/types'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

const kinds: VideoKind[] = ['workshop', 'showroom', 'delivery']
const grid = 'grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-6 lg:gap-x-8 lg:gap-y-14'

/** Rows of two bigger films first, then rows of three, so no row ends with a gap. */
function filmSpan(index: number, count: number) {
  const big = count === 1 ? 1 : count % 3 === 0 ? 0 : count % 3 === 2 ? 2 : 4
  return `${index === 0 && count % 2 ? 'sm:col-span-2 ' : ''}${index < big ? 'lg:col-span-3' : 'lg:col-span-2'}`
}

export function Videos() {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const requested = params.get('kind')
  const kind = kinds.find((value) => value === requested)
  const videos = useApi(() => getVideos(), [])
  // The first film plays beside the title, so the full list goes on from the second.
  const [main, ...rest] = videos.data ?? []
  const visible = videos.data && (kind ? videos.data.filter((video) => video.kind === kind) : rest)
  usePageMeta(kind ? `${t.videos.kinds[kind]} — ${t.meta.videos}` : t.meta.videos, t.videos.lead)

  return (
    <>
      <PageHeader title={t.videos.title} lead={t.videos.lead} aside={main ? <VideoCard video={main} large /> : videos.error ? null : <div className="skeleton aspect-video rounded-[18px]" />}>
        <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="btn btn-outline">
          <TikTokIcon /> {t.videos.follow}
        </a>
      </PageHeader>

      <section className="pb-20 sm:pb-28">
        <div className="container-site">
          <nav aria-label={t.nav.videos} className="-mx-4 mb-10 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            <Link to="/videos" aria-current={!kind ? 'page' : undefined} className="chip shrink-0">
              {t.videos.all}
            </Link>
            {kinds.map((value) => (
              <Link key={value} to={`/videos?kind=${value}`} aria-current={kind === value ? 'page' : undefined} className="chip shrink-0">
                {t.videos.kinds[value]}
              </Link>
            ))}
          </nav>

          {videos.error ? (
            <ErrorState />
          ) : !visible ? (
            <CardSkeletons className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8" />
          ) : visible.length === 0 && (kind || !main) ? (
            <EmptyState text={t.videos.empty} />
          ) : (
            <div className={grid}>
              {visible.map((video, index) => (
                <div key={video.id} className={filmSpan(index, visible.length)}>
                  <VideoCard video={video} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
