import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'

type Props = {
  product: Product
  room?: Room
  sizes?: string
}

export function ProductCard({ product, room, sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw' }: Props) {
  const { t, pick } = useLanguage()
  const name = pick(product.name)
  return (
    <Link to={`/showroom/${product.slug}`} className="group block">
      <div className="media-frame media-zoom aspect-[4/5]">
        <Img photo={product.photos[0]} alt={name} sizes={sizes} />
        {product.tag && <span className="tag absolute left-4 top-4">{t.common.tag[product.tag]}</span>}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          {room && <p className="kicker text-[10px]">{pick(room.name)}</p>}
          <h3 className="mt-1.5 font-display text-xl font-medium leading-tight text-ink sm:text-2xl">{name}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-ink-muted">{pick(product.summary)}</p>
        </div>
        <span className="mt-6 hidden h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 text-ink transition duration-300 ease-soft group-hover:border-brand group-hover:bg-brand group-hover:text-white sm:grid">
          <ArrowRight size={16} aria-hidden="true" />
          <span className="sr-only">{t.common.viewPiece}</span>
        </span>
      </div>
    </Link>
  )
}
