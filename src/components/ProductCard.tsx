import { Link } from 'react-router-dom'
import type { Product, Room } from '../data/types'
import { useLanguage } from '../i18n'
import { Img } from './Img'
import { Price } from './Price'
import { ProductBadges } from './ProductBadges'

type Props = {
  product: Product
  room?: Room
  sizes?: string
}

export function ProductCard({ product, room, sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw' }: Props) {
  const { pick } = useLanguage()
  const name = pick(product.name)
  return (
    <Link to={`/showroom/${product.slug}`} className="group block">
      <div className="media-frame media-zoom aspect-[4/5]">
        <Img photo={product.photos[0]} alt={name} sizes={sizes} />
        <ProductBadges product={product} />
      </div>
      <h3 className="h-title mt-4 text-lg transition-colors group-hover:text-brand">{name}</h3>
      {room && <p className="mt-0.5 text-sm text-ink-muted">{pick(room.name)}</p>}
      <Price product={product} className="mt-2 text-[15px]" />
    </Link>
  )
}
