import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/SectionHeading'
import { ProductCard } from '../components/ProductCard'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States'
import { getProducts, getRooms } from '../data/api'
import { useApi } from '../hooks/useApi'
import { usePageMeta } from '../hooks/usePageMeta'
import { useLanguage } from '../i18n'

const grid = 'grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8'

export function Showroom() {
  const { t, pick } = useLanguage()
  const [params] = useSearchParams()
  const rooms = useApi(getRooms)
  const products = useApi(() => getProducts())

  const roomSlug = params.get('room')
  const activeRoom = rooms.data?.find((room) => room.slug === roomSlug)
  const visible = products.data?.filter((product) => !activeRoom || product.room === activeRoom.slug)
  usePageMeta(activeRoom ? `${pick(activeRoom.name)} — ${t.meta.showroom}` : t.meta.showroom, activeRoom ? pick(activeRoom.tagline) : t.showroom.lead)

  return (
    <>
      <PageHeader kicker={t.showroom.kicker} title={activeRoom ? pick(activeRoom.name) : t.showroom.title} lead={activeRoom ? pick(activeRoom.tagline) : t.showroom.lead} />

      <section className="pb-20 sm:pb-28">
        <div className="container-site">
          {/* Room filter. Plain links, so every filtered view has its own shareable URL. */}
          <nav aria-label={t.nav.browseRooms} className="-mx-4 mb-10 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            <Link to="/showroom" aria-current={!roomSlug ? 'page' : undefined} className="chip shrink-0">
              {t.showroom.all}
            </Link>
            {rooms.data?.map((room) => (
              <Link key={room.slug} to={`/showroom?room=${room.slug}`} aria-current={roomSlug === room.slug ? 'page' : undefined} className="chip shrink-0">
                {pick(room.name)}
              </Link>
            ))}
            {visible && <span className="ml-auto hidden self-center text-sm text-ink-muted sm:block">{t.common.pieces(visible.length)}</span>}
          </nav>

          {products.error || rooms.error ? (
            <ErrorState />
          ) : !visible ? (
            <CardSkeletons className={grid} />
          ) : visible.length === 0 ? (
            <EmptyState text={t.showroom.empty} />
          ) : (
            <div className={grid}>
              {visible.map((product) => (
                <ProductCard key={product.slug} product={product} room={rooms.data?.find((room) => room.slug === product.room)} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
