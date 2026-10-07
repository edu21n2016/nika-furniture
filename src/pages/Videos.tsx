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
const grid = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8'

export function Videos() {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const requested = params.get('kind')
  const kind = kinds.find((value) => value === requested)
  const videos = useApi(() => getVideos(), [])
  const visible = videos.data?.filter((video) => !kind || video.kind === kind)
  usePageMeta(kind ? `${t.videos.kinds[kind]} — ${t.meta.videos}` : t.meta.videos, t.videos.lead)

  return (
    <>
      <PageHeader kicker={t.videos.kicker} title={t.videos.title} lead={t.videos.lead}>
        <a href={site.socials.tiktok} target="_blank" rel="noreferrer" className="btn btn-outline">
          <TikTokIcon /> {t.videos.follow}
        </a>
      </PageHeader>

      <section className="pb-20 sm:pb-28">
        <div className="container-site">
          <nav aria-label={t.videos.kicker} className="-mx-4 mb-10 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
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
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <EmptyState text={t.videos.empty} />
          ) : (
            <div className={grid}>
              {visible.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
